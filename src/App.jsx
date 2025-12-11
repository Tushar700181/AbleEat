
import { useState } from 'react';
import MainLayout from './layouts/MainLayout';
import CameraModule from './features/camera/CameraModule';
import ChatModule from './features/chat/ChatModule';
import ResultsPanel from './features/results/ResultsPanel';

function App() {
  const [userProfile, setUserProfile] = useState({
    height: '',
    heightUnit: 'cm',
    weight: '',
    weightUnit: 'kg',
    allergies: '',
    notes: ''
  });

  const [activeImage, setActiveImage] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResults, setAnalysisResults] = useState({ items: [] });

  // Chat State
  const [chatMessages, setChatMessages] = useState([
    { role: 'system', content: 'Hello! I can help you analyze your food choices. Upload an image to start.' }
  ]);

  const handleProfileUpdate = (data) => {
    setUserProfile(data);
    console.log('Profile Updated:', data);
  };

  const handleSendMessage = (text) => {
    // Add user message
    const newMessage = { role: 'user', content: text };
    setChatMessages(prev => [...prev, newMessage]);

    // Mock response (TODO: Connect to backend)
    setTimeout(() => {
      const response = { role: 'system', content: `I received: "${text}".Once we connect the backend, I'll give you specific dietary advice!` };
      setChatMessages(prev => [...prev, response]);
    }, 1000);
  };

  const handleImageCapture = (imageData) => {
    setActiveImage(imageData);
    if (imageData) {
      // Trigger analysis automatically or wait for user? 
      // Spec says: User triggers "Analyze".
      // We can enable the analyze button in the results panel or main view.
      console.log("Image set for analysis");
      setIsAnalyzing(true);

      // Mock Analysis Request
      setTimeout(() => {
        const mockResponse = {
          items: [
            {
              name: "Chocolate Bar",
              ingredients: ["Sugar", "Milk Solids", "Cocoa Butter", "Emulsifiers"],
              warnings: ["Contains High Sugar", "Contains Dairy"],
              decision: "AVOID"
            },
            {
              name: "Apple",
              ingredients: ["Apple"],
              warnings: [],
              decision: "EAT"
            }
          ]
        };
        setAnalysisResults(mockResponse);
        setIsAnalyzing(false);

        // Notify Chatbot
        setChatMessages(prev => [...prev, {
          role: 'system',
          content: `Analysis complete. I found ${mockResponse.items.length} items. Check the results panel for details.`
        }]);
      }, 2000);
    }
  };

  const handleExplain = (item) => {
    console.log("Explain item:", item);
    // Add question to chat
    const question = `Why should I ${item.decision.toLowerCase()} the ${item.name}?`;
    setChatMessages(prev => [...prev, { role: 'user', content: question }]);

    // Mock Explanation
    setTimeout(() => {
      const explanation = item.decision === 'AVOID'
        ? `You should avoid ${item.name} because it contains ingredients like ${item.ingredients.join(', ')} which may conflict with your goal of ${userProfile.notes || 'healthy eating'}.`
        : `${item.name} is safe to eat. It contains simple ingredients: ${item.ingredients.join(', ')}.`;

      setChatMessages(prev => [...prev, { role: 'system', content: explanation }]);
    }, 1000);
  };

  return (
    <MainLayout userProfile={userProfile} onUpdateProfile={handleProfileUpdate}>
      {/* Container with gap for "floating" feel, no borders */}
      <div className="flex-1 flex flex-col md:flex-row gap-4 p-4 w-full h-full">

        {/* Left Section (60%) - Camera */}
        <section className="w-full md:w-[60%] flex flex-col h-full relative z-10">
          <div className="h-full bg-black/20 backdrop-blur-md rounded-3xl overflow-hidden border border-white/5 shadow-2xl">
            <CameraModule onImageCapture={handleImageCapture} isAnalyzing={isAnalyzing} />
          </div>
        </section>

        {/* Right Section (40%) - Results & Chatbot */}
        <section className="w-full md:w-[40%] flex flex-col h-full z-10 gap-4">

          {/* Results Panel (50%) */}
          <div className="flex-1 bg-black/20 backdrop-blur-md rounded-3xl overflow-hidden border border-white/5 shadow-2xl relative">
            <div className="absolute inset-0 overflow-y-auto p-6 no-scrollbar">
              <ResultsPanel
                results={analysisResults}
                isAnalyzing={isAnalyzing}
                onExplain={handleExplain}
              />
            </div>
          </div>

          {/* Chatbot Module (50%) */}
          <div className="flex-1 bg-black/20 backdrop-blur-md rounded-3xl overflow-hidden border border-white/5 shadow-2xl relative">
            <div className="absolute inset-0 flex flex-col">
              <ChatModule
                messages={chatMessages}
                onSendMessage={handleSendMessage}
                disabled={!activeImage}
              />
            </div>
          </div>
        </section>
      </div>
    </MainLayout>
  );
}

export default App;

