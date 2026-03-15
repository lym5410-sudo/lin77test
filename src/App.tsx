import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, Type } from '@google/genai';
import { Camera, RefreshCcw, ArrowLeft, Sparkles, AlertCircle, RotateCcw, Download, X, Image as ImageIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Types ---
declare global {
  interface Window {
    aistudio?: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

// --- Services ---
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const validateProfession = async (profession: string) => {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `A kindergarten child said they want to be a '${profession}' when they grow up. 
    1. Is this a safe, appropriate profession?
    2. Provide a simple, educational, and interesting fun fact about this profession for a 5-year-old (e.g., "消防員會穿著耐高溫的衣服來保護自己").
    Answer in Traditional Chinese.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          isSafe: { type: Type.BOOLEAN },
          reason: { type: Type.STRING },
          suggestedAlternative: { type: Type.STRING },
          funFact: { type: Type.STRING, description: "A simple fun fact in Traditional Chinese." }
        },
        required: ["isSafe", "reason", "suggestedAlternative", "funFact"]
      }
    }
  });
  return JSON.parse(response.text || "{}");
};

const generateProfessionImage = async (profession: string, imageBase64: string, mimeType: string) => {
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        {
          inlineData: {
            data: imageBase64,
            mimeType: mimeType,
          },
        },
        {
          text: `Transform this person into a ${profession}. The person is a kindergarten child. CRITICAL: Strictly preserve the child's exact facial features, identity, and expression from the original photo. Do not alter the face. Dress them up in a highly realistic ${profession} outfit and place them in a highly realistic, photographic background relevant to the profession. The overall style should be a high-quality, realistic photograph. Ensure the image is completely safe and appropriate for children.`,
        },
      ],
    },
  });
  
  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
    }
  }
  throw new Error("No image generated");
};

const playMagicSound = () => {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    
    // Play a magical arpeggio (C5, E5, G5, C6, E6)
    const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51];
    
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.value = freq;
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      const startTime = ctx.currentTime + i * 0.08;
      
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(0.2, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.5);
      
      osc.start(startTime);
      osc.stop(startTime + 0.5);
    });
  } catch (e) {
    console.error("Audio playback failed", e);
  }
};

// --- Components ---
// --- Components ---
interface CameraCaptureProps {
  key?: string;
  onCapture: (base64: string) => void;
  onBack: () => void;
}

function CameraCapture({ onCapture, onBack }: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');

  useEffect(() => {
    let currentStream: MediaStream | null = null;
    const initCamera = async () => {
      try {
        currentStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode }
        });
        if (videoRef.current) {
          videoRef.current.srcObject = currentStream;
        }
      } catch (err) {
        console.error("Error accessing camera:", err);
        alert("無法存取相機，請確認已給予權限！");
      }
    };
    initCamera();
    return () => {
      if (currentStream) {
        currentStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [facingMode]);

  const handleCapture = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        if (facingMode === 'user') {
          ctx.translate(canvas.width, 0);
          ctx.scale(-1, 1);
        }
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        const base64 = canvas.toDataURL('image/jpeg', 0.8);
        onCapture(base64);
      }
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -50 }}
      className="flex flex-col items-center justify-center min-h-screen p-4 w-full max-w-md mx-auto"
    >
      <div className="w-full flex justify-between items-center mb-6">
         <button onClick={onBack} className="p-3 bg-white rounded-full shadow-sm text-gray-700 hover:bg-gray-50 transition">
           <ArrowLeft size={24} />
         </button>
         <h2 className="text-2xl font-black text-[#FF6B6B]">拍張照片吧！</h2>
         <div className="w-12"></div>
      </div>
      <div className="relative w-full aspect-[3/4] bg-black rounded-[2rem] overflow-hidden shadow-2xl border-4 border-white">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          className="w-full h-full object-cover"
          style={{ transform: facingMode === 'user' ? 'scaleX(-1)' : 'none' }}
        />
        <div className="absolute bottom-8 left-0 right-0 flex justify-center items-center gap-8">
          <button onClick={() => setFacingMode(p => p === 'user' ? 'environment' : 'user')} className="p-4 bg-black/40 backdrop-blur-md rounded-full text-white hover:bg-black/60 transition">
            <RefreshCcw size={24} />
          </button>
          <button onClick={handleCapture} className="w-20 h-20 bg-white/40 backdrop-blur-md rounded-full flex items-center justify-center hover:bg-white/60 transition">
            <div className="w-16 h-16 bg-white rounded-full shadow-sm"></div>
          </button>
          <div className="w-[56px]"></div>
        </div>
      </div>
    </motion.div>
  );
}

// --- Main App ---
type Step = 'home' | 'camera' | 'processing' | 'result' | 'error';

interface GeneratedPhoto {
  id: string;
  profession: string;
  url: string;
}

export default function App() {
  const [step, setStep] = useState<Step>('home');
  const [profession, setProfession] = useState('');
  const [photoBase64, setPhotoBase64] = useState('');
  const [resultImage, setResultImage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [suggestedAlt, setSuggestedAlt] = useState('');
  const [funFact, setFunFact] = useState('');
  
  const [album, setAlbum] = useState<GeneratedPhoto[]>([]);
  const [viewingPhoto, setViewingPhoto] = useState<GeneratedPhoto | null>(null);

  const PRESET_PROFESSIONS = ['太空人', '醫生', '消防員', '老師', '廚師', '警察', '畫家', '科學家'];

  const handleProcess = async (base64: string) => {
    setPhotoBase64(base64);
    setStep('processing');
    try {
      const validation = await validateProfession(profession);
      if (!validation.isSafe) {
        setErrorMsg(validation.reason);
        setSuggestedAlt(validation.suggestedAlternative);
        setStep('error');
        return;
      }

      const base64Data = base64.split(',')[1];
      const mimeType = base64.split(';')[0].split(':')[1];
      const generatedUrl = await generateProfessionImage(profession, base64Data, mimeType);
      
      setResultImage(generatedUrl);
      setFunFact(validation.funFact);
      setAlbum(prev => [{ id: Date.now().toString(), profession, url: generatedUrl }, ...prev]);
      playMagicSound();
      setStep('result');
    } catch (err) {
      console.error(err);
      setErrorMsg("哎呀！魔法棒好像有點故障了，請再試一次！");
      setStep('error');
    }
  };

  const renderHome = () => (
    <motion.div 
      key="home"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="flex flex-col items-center justify-start min-h-screen p-6 w-full max-w-md mx-auto pt-12 pb-24"
    >
      <div className="bg-white p-8 rounded-[3rem] shadow-xl w-full flex flex-col items-center border-4 border-[#FFD93D] mb-12">
        <div className="w-24 h-24 bg-[#FFD93D] rounded-full flex items-center justify-center mb-6 shadow-inner">
          <Sparkles size={48} className="text-white" />
        </div>
        <h1 className="text-4xl font-black text-[#FF6B6B] mb-2 text-center tracking-wide">夢想職業</h1>
        <p className="text-xl text-gray-500 mb-8 text-center font-medium">長大後，你想成為什麼呢？</p>
        
        <input 
          type="text" 
          value={profession}
          onChange={(e) => setProfession(e.target.value)}
          placeholder="輸入你的夢想..."
          className="w-full text-2xl p-4 rounded-2xl border-4 border-gray-100 focus:outline-none focus:border-[#4ECDC4] text-center mb-6 shadow-sm transition-colors"
        />

        <div className="flex flex-wrap justify-center gap-2 mb-8">
          {PRESET_PROFESSIONS.map(p => (
            <button 
              key={p}
              onClick={() => setProfession(p)}
              className={`px-4 py-2 rounded-full text-lg font-bold transition-all ${profession === p ? 'bg-[#4ECDC4] text-white shadow-md scale-105' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
            >
              {p}
            </button>
          ))}
        </div>

        <button 
          onClick={() => {
            if(profession.trim()) setStep('camera');
          }}
          disabled={!profession.trim()}
          className="w-full py-4 bg-[#FF6B6B] text-white text-2xl font-black rounded-full shadow-lg hover:bg-[#ff5252] disabled:opacity-50 disabled:cursor-not-allowed transition-all transform active:scale-95"
        >
          開始變身！
        </button>
      </div>

      {album.length > 0 && (
        <div className="w-full">
          <h3 className="text-2xl font-black text-[#FF6B6B] mb-6 flex items-center justify-center gap-2">
            <ImageIcon size={28} />
            夢想相簿
          </h3>
          <div className="grid grid-cols-3 gap-4">
            {album.map(photo => (
              <motion.div 
                key={photo.id}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setViewingPhoto(photo)}
                className="aspect-[3/4] rounded-2xl overflow-hidden shadow-md border-4 border-white cursor-pointer relative group bg-gray-100"
              >
                <img src={photo.url} alt={photo.profession} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-center pb-3">
                  <span className="text-white font-bold text-sm drop-shadow-md">{photo.profession}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );

  const renderProcessing = () => (
    <motion.div 
      key="processing"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex flex-col items-center justify-center min-h-screen p-6 w-full max-w-md mx-auto text-center"
    >
      <div className="relative w-40 h-40 mb-8">
        <div className="absolute inset-0 border-8 border-[#FFD93D] border-t-[#FF6B6B] rounded-full animate-spin"></div>
        <div className="absolute inset-0 flex items-center justify-center">
          <Sparkles size={48} className="text-[#FF6B6B] animate-pulse" />
        </div>
      </div>
      <h2 className="text-3xl font-black text-[#FF6B6B] mb-4">
        正在施展魔法...
      </h2>
      <p className="text-xl text-gray-600 font-medium">
        把你變成最棒的<span className="text-[#4ECDC4] font-bold mx-1">{profession}</span>！
      </p>
    </motion.div>
  );

  const renderResult = () => (
    <motion.div 
      key="result"
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0 }}
      className="flex flex-col items-center justify-center min-h-screen p-6 w-full max-w-md mx-auto"
    >
      <h2 className="text-3xl font-black text-[#FF6B6B] mb-6 text-center">
        哇！你是最棒的<br/><span className="text-[#4ECDC4] text-4xl">{profession}</span>！
      </h2>
      
      <div className="w-full aspect-[3/4] rounded-[2rem] overflow-hidden shadow-2xl mb-6 border-8 border-white bg-white">
        <img src={resultImage} alt="Generated" className="w-full h-full object-cover" />
      </div>

      {funFact && (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white/80 backdrop-blur-sm p-4 rounded-2xl border-2 border-[#FFD93D] mb-6 w-full shadow-sm"
        >
          <p className="text-[#FF6B6B] font-black text-lg mb-1 flex items-center gap-2">
            <Sparkles size={18} /> 你知道嗎？
          </p>
          <p className="text-gray-700 font-medium leading-relaxed">
            {funFact}
          </p>
        </motion.div>
      )}

      <div className="flex flex-col gap-4 w-full">
        <div className="flex gap-4 w-full">
          <button 
            onClick={() => {
              const a = document.createElement('a');
              a.href = resultImage;
              a.download = `my-dream-${profession}.png`;
              a.click();
            }}
            className="flex-1 py-4 bg-white text-[#FF6B6B] text-xl font-bold rounded-full shadow-md flex items-center justify-center gap-2 hover:bg-gray-50 transition-colors"
          >
            <Download size={24} />
            儲存
          </button>
          <button 
            onClick={() => {
              setStep('home');
              setProfession('');
              setPhotoBase64('');
              setResultImage('');
            }}
            className="flex-1 py-4 bg-[#4ECDC4] text-white text-xl font-bold rounded-full shadow-md flex items-center justify-center gap-2 hover:bg-[#45b7af] transition-colors"
          >
            <RotateCcw size={24} />
            再玩一次
          </button>
        </div>
      </div>
    </motion.div>
  );

  const renderError = () => (
    <motion.div 
      key="error"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="flex flex-col items-center justify-center min-h-screen p-6 w-full max-w-md mx-auto text-center"
    >
      <div className="w-24 h-24 bg-red-100 rounded-full flex items-center justify-center mb-6">
        <AlertCircle size={48} className="text-red-500" />
      </div>
      <h2 className="text-3xl font-black text-gray-800 mb-4">等一下喔！</h2>
      <p className="text-xl text-gray-600 mb-8 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        {errorMsg}
      </p>
      
      {suggestedAlt && (
        <div className="mb-8 w-full">
          <p className="text-lg text-gray-500 mb-4 font-medium">不如我們試試看這個：</p>
          <button 
            onClick={() => {
              setProfession(suggestedAlt);
              setStep('camera');
            }}
            className="w-full py-4 bg-[#FFD93D] text-gray-800 text-2xl font-black rounded-full shadow-md hover:bg-[#f4c822] transition-colors"
          >
            成為{suggestedAlt}
          </button>
        </div>
      )}

      <button 
        onClick={() => setStep('home')}
        className="w-full py-4 bg-gray-200 text-gray-700 text-xl font-bold rounded-full shadow-sm hover:bg-gray-300 transition-colors"
      >
        換一個夢想
      </button>
    </motion.div>
  );

  return (
    <div className="min-h-screen bg-[#FFFBEC] font-sans selection:bg-[#FFD93D] selection:text-gray-900 overflow-y-auto">
      <AnimatePresence mode="wait">
        {step === 'home' && renderHome()}
        {step === 'camera' && <CameraCapture key="camera" onCapture={handleProcess} onBack={() => setStep('home')} />}
        {step === 'processing' && renderProcessing()}
        {step === 'result' && renderResult()}
        {step === 'error' && renderError()}
      </AnimatePresence>

      {/* Full Screen Photo Viewer */}
      <AnimatePresence>
        {viewingPhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4 md:p-12"
            onClick={() => setViewingPhoto(null)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="relative max-w-3xl w-full max-h-[90vh] flex flex-col items-center"
              onClick={e => e.stopPropagation()}
            >
              <button 
                onClick={() => setViewingPhoto(null)}
                className="absolute -top-12 right-0 md:-right-12 p-2 text-white/70 hover:text-white transition bg-white/10 rounded-full"
              >
                <X size={32} />
              </button>
              <img 
                src={viewingPhoto.url} 
                alt={viewingPhoto.profession} 
                className="w-full h-auto max-h-[80vh] object-contain rounded-2xl shadow-2xl" 
              />
              <div className="mt-6 text-white text-3xl font-black tracking-widest bg-black/50 px-8 py-3 rounded-full backdrop-blur-sm">
                {viewingPhoto.profession}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
