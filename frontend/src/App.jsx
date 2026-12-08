import { useState, useEffect } from 'react';
import MainLayout from './layouts/MainLayout';
import CameraModule from './features/camera/CameraModule';
import ChatModule from './features/chat/ChatModule';
import ResultsPanel from './features/results/ResultsPanel';
import { foodAPI } from './services/api';

// Turn the profile form into the shape the backend expects
function toBackendProfile(profile) {
  return {
    name: 'User',
    goal: profile.notes || 'healthy eating',
    gender: profile.gender || 'not specified',
    height: profile.height ? `${profile.height}${profile.heightUnit}` : '',
    weight: profile.weight ? `${profile.weight}${profile.weightUnit}` : '',
    allergies: profile.allergies ? profile.allergies.split(',').map(a => a.trim()).filter(Boolean) : []
  };
}

function App() {
  const [userProfile, setUserProfile] = useState({
    height: '',
    heightUnit: 'cm',
    weight: '',
    weightUnit: 'kg',
    allergies: '',
    notes: '',
    gender: ''
  });

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [analysisResults, setAnalysisResults] = useState({ items: [] });

  const [chatMessages, setChatMessages] = useState([
    { role: 'system', content: 'Hello! I can help you analyze your food choices. Scan a food label or fresh produce to start, or just ask me a question.' }
  ]);

  // Free hosting puts the server to sleep when idle; wake it on page load
  useEffect(() => {
    let done = false;
    const slowNotice = setTimeout(() => {
      if (!done) {
        setChatMessages(prev => [...prev, {
          role: 'system',
          content: 'Waking up the server (free hosting sleeps when idle). This can take up to a minute the first time.'
        }]);
      }
    }, 3000);
    foodAPI.healthCheck()
      .then(() => {
        if (done) return;
        done = true;
        setChatMessages(prev => prev.some(m => m.content.startsWith('Waking up'))
          ? [...prev, { role: 'system', content: 'Server is ready. Go ahead!' }]
          : prev);
      })
      .catch(() => { done = true; })
      .finally(() => clearTimeout(slowNotice));
    return () => { done = true; clearTimeout(slowNotice); };
  }, []);

  const handleProfileUpdate = (data) => {
    setUserProfile(data);
  };

  const handleSendMessage = async (text) => {
    setChatMessages(prev => [...prev, { role: 'user', content: text }]);
    setIsThinking(true);

    try {
      const analysisContext = {};
      if (analysisResults.items.length > 0) {
        const lastItem = analysisResults.items[0];
        analysisContext.last_analysis = `${lastItem.name} - ${lastItem.decision} - ${lastItem.recommendation?.reasoning || ''}`;
      }

      const aiResponse = await foodAPI.chatWithAI(text, toBackendProfile(userProfile), analysisContext);
      setChatMessages(prev => [...prev, { role: 'system', content: aiResponse }]);
    } catch (error) {
      setChatMessages(prev => [...prev, {
        role: 'system',
        content: `Sorry, I'm having trouble responding right now. Is the backend running? (${error.message})`
      }]);
    } finally {
      setIsThinking(false);
    }
  };

  const handleImageCapture = async (imageData, mode) => {
    if (!imageData) {
      setAnalysisResults({ items: [] });
      return;
    }

    setIsAnalyzing(true);
    const isFresh = mode === 'fresh';

    try {
      const backendResponse = await foodAPI.analyzeFood(imageData, isFresh, toBackendProfile(userProfile));
      const transformed = foodAPI.transformResponse(backendResponse, isFresh);
      setAnalysisResults(transformed);

      if (!transformed.error) {
        const itemName = transformed.items[0]?.name || 'your food';
        setChatMessages(prev => [...prev, {
          role: 'system',
          content: `I analyzed ${itemName}. Check the results panel for details, or ask me why.`
        }]);
      }
    } catch (error) {
      setAnalysisResults({ items: [], error: `Analysis failed: ${error.message}` });
      setChatMessages(prev => [...prev, {
        role: 'system',
        content: "Sorry, I couldn't analyze the image. Please try again."
      }]);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleExplain = (item) => {
    handleSendMessage(`Why should I ${item.decision.toLowerCase()} the ${item.name}?`);
  };

  return (
    <MainLayout userProfile={userProfile} onUpdateProfile={handleProfileUpdate}>
      {/* Container with gap for "floating" feel, no borders */}
      <div className="flex-1 flex flex-col md:flex-row gap-4 p-4 w-full h-full min-h-0">

        {/* Left Section (60%) - Camera */}
        <section className="w-full md:w-[60%] flex flex-col h-full relative z-10 min-h-[320px]">
          <div className="h-full bg-black/20 backdrop-blur-md rounded-3xl overflow-hidden border border-white/5 shadow-2xl">
            <CameraModule onImageCapture={handleImageCapture} isAnalyzing={isAnalyzing} />
          </div>
        </section>

        {/* Right Section (40%) - Results & Chatbot */}
        <section className="w-full md:w-[40%] flex flex-col h-full z-10 gap-4 min-h-0">
          <div className="flex-1 bg-black/20 backdrop-blur-md rounded-3xl overflow-hidden border border-white/5 shadow-2xl relative min-h-[240px]">
            <div className="absolute inset-0 overflow-y-auto p-6 no-scrollbar">
              <ResultsPanel
                results={analysisResults}
                isAnalyzing={isAnalyzing}
                onExplain={handleExplain}
              />
            </div>
          </div>

          <div className="flex-1 bg-black/20 backdrop-blur-md rounded-3xl overflow-hidden border border-white/5 shadow-2xl relative min-h-[240px]">
            <div className="absolute inset-0 flex flex-col">
              <ChatModule
                messages={chatMessages}
                onSendMessage={handleSendMessage}
                isThinking={isThinking}
              />
            </div>
          </div>
        </section>
      </div>
    </MainLayout>
  );
}

export default App;
