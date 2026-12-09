import { useState, useEffect, useRef } from 'react';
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
  const [userProfile, setUserProfile] = useState(() => {
    const empty = { height: '', heightUnit: 'cm', weight: '', weightUnit: 'kg', allergies: '', notes: '', gender: '' };
    try {
      return { ...empty, ...JSON.parse(localStorage.getItem('ableeat-profile') || '{}') };
    } catch {
      return empty;
    }
  });
  const [server, setServer] = useState({ status: 'checking', mode: null });

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [analysisResults, setAnalysisResults] = useState({ items: [] });
  const resultsRef = useRef(null);

  const [chatMessages, setChatMessages] = useState([
    { role: 'system', content: 'Hello! I can help you analyze your food choices. Scan a food label or fresh produce to start, or just ask me a question.' }
  ]);

  // Free hosting puts the server to sleep when idle; wake it on page load
  useEffect(() => {
    let done = false;
    const slowNotice = setTimeout(() => {
      if (!done) {
        setServer(prev => ({ ...prev, status: 'waking' }));
        setChatMessages(prev => [...prev, {
          role: 'system',
          content: 'Waking up the server (free hosting sleeps when idle). This can take up to a minute the first time.'
        }]);
      }
    }, 3000);
    foodAPI.healthCheck()
      .then((health) => {
        if (done) return;
        done = true;
        setServer({ status: 'online', mode: health?.mode || null });
        setChatMessages(prev => prev.some(m => m.content.startsWith('Waking up'))
          ? [...prev, { role: 'system', content: 'Server is ready. Go ahead!' }]
          : prev);
      })
      .catch(() => {
        if (done) return;
        done = true;
        setServer({ status: 'offline', mode: null });
      })
      .finally(() => clearTimeout(slowNotice));
    return () => { done = true; clearTimeout(slowNotice); };
  }, []);

  const handleProfileUpdate = (data) => {
    setUserProfile(data);
    try {
      localStorage.setItem('ableeat-profile', JSON.stringify(data));
    } catch {
      // storage unavailable (private mode): keep it in memory only
    }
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

      const aiResponse = await foodAPI.chatWithAI(text, toBackendProfile(userProfile), analysisContext, userProfile.healthReportText);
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
    // On phones the results sit below the camera: bring them into view
    if (window.matchMedia('(max-width: 767px)').matches) {
      setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    }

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
    <MainLayout userProfile={userProfile} onUpdateProfile={handleProfileUpdate} server={server}>
      {/* Container with gap for "floating" feel, no borders */}
      <div className="flex-1 flex flex-col md:flex-row gap-4 p-3 md:p-4 w-full md:h-full md:min-h-0">

        {/* Left Section (60%) - Camera */}
        <section className="w-full md:w-[60%] flex flex-col h-[640px] md:h-full relative z-10">
          <div className="h-full bg-black/30 rounded-3xl overflow-hidden border border-white/5 shadow-2xl">
            <CameraModule onImageCapture={handleImageCapture} isAnalyzing={isAnalyzing} />
          </div>
        </section>

        {/* Right Section (40%) - Results & Chatbot */}
        <section className="w-full md:w-[40%] flex flex-col md:h-full z-10 gap-4 md:min-h-0">
          <div ref={resultsRef} className="scroll-mt-20 shrink-0 md:shrink md:flex-1 bg-black/30 rounded-3xl overflow-hidden border border-white/5 shadow-2xl relative h-[420px] md:h-auto">
            <div className="absolute inset-0 overflow-y-auto p-4 md:p-6 no-scrollbar">
              <ResultsPanel
                results={analysisResults}
                isAnalyzing={isAnalyzing}
                onExplain={handleExplain}
              />
            </div>
          </div>

          <div className="shrink-0 md:shrink md:flex-1 bg-black/30 rounded-3xl overflow-hidden border border-white/5 shadow-2xl relative h-[480px] md:h-auto">
            <div className="absolute inset-0 flex flex-col">
              <ChatModule
                messages={chatMessages}
                onSendMessage={handleSendMessage}
                isThinking={isThinking}
                suggestions={analysisResults.items.length > 0
                  ? [
                    `Is ${analysisResults.items[0].name} good for ${userProfile.notes ? userProfile.notes.toLowerCase() : 'me'}?`,
                    `Healthier alternatives to ${analysisResults.items[0].name}?`,
                    'How much can I eat in a day?',
                  ]
                  : [
                    'What should I eat for more protein?',
                    'Which snacks are best for weight loss?',
                    'What does my health report say?',
                  ]}
              />
            </div>
          </div>
        </section>
      </div>
    </MainLayout>
  );
}

export default App;
