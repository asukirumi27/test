import React, { useState, useEffect, useRef, useCallback } from "react";
import { 
  Upload, 
  Send, 
  Download, 
  User, 
  Copy, 
  Check, 
  FileText, 
  X, 
  AlertCircle,
  Cloud,
  Dog,
  Share2,
  Trash2,
  Languages,
  Palette,
  Moon,
  Sun,
  Heart
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { nanoid } from "nanoid";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

// Utility for tailwind classes
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface FileData {
  id: string;
  name: string;
  size: number;
  type: string;
  url: string;
  senderId: string;
  senderName: string;
  timestamp: number;
}

type Theme = 'default' | 'pink' | 'blue' | 'dark';
type Language = 'en' | 'th';

const translations = {
  en: {
    appName: "AIIONShare",
    tagline: "Cute Shiba File Sharing",
    yourId: "Your Shiba ID",
    sendAFile: "Send a File",
    recipientId: "Recipient's Shiba ID",
    enterId: "Enter ID (e.g. AB12CD)",
    chooseFile: "Choose File",
    clickToPick: "Click to pick a file",
    flyAway: "Fly Away!",
    sending: "Sending...",
    yourNest: "Your Kennel",
    emptyNest: "Your kennel is empty!",
    shareIdHint: "Share your ID with friends to receive files.",
    howItWorks: "How it works",
    step1: "1. Give your Shiba ID to a friend.",
    step2: "2. They enter your ID and pick a file.",
    step3: "3. The file flies directly to your kennel! 🐕✨",
    connected: "Connected to Shiba Network",
    connecting: "Trying to connect...",
    from: "From",
    privacy: "Privacy",
    terms: "Terms",
    support: "Support",
    footer: "© 2026 AIIONShare • No accounts, just shibas.",
    selectFileError: "Please select a file and enter a recipient ID!",
    networkError: "Network error. Is the server running?",
    newFile: "New File Received!",
    newFileBody: "sent you",
    theme: "Theme",
    language: "Language"
  },
  th: {
    appName: "AIIONShare",
    tagline: "แชร์ไฟล์น้องชิบะสุดน่ารัก",
    yourId: "รหัสชิบะของคุณ",
    sendAFile: "ส่งไฟล์",
    recipientId: "รหัสชิบะของผู้รับ",
    enterId: "ใส่รหัส (เช่น AB12CD)",
    chooseFile: "เลือกไฟล์",
    clickToPick: "คลิกเพื่อเลือกไฟล์",
    flyAway: "ส่งเลย!",
    sending: "กำลังส่ง...",
    yourNest: "บ้านของคุณ",
    emptyNest: "บ้านของคุณว่างเปล่า!",
    shareIdHint: "แชร์รหัสของคุณให้เพื่อนเพื่อรับไฟล์",
    howItWorks: "วิธีใช้งาน",
    step1: "1. ให้รหัสชิบะของคุณกับเพื่อน",
    step2: "2. เพื่อนใส่รหัสของคุณและเลือกไฟล์",
    step3: "3. ไฟล์จะบินตรงมาที่บ้านของคุณทันที! 🐕✨",
    connected: "เชื่อมต่อกับเครือข่ายชิบะแล้ว",
    connecting: "กำลังพยายามเชื่อมต่อ...",
    from: "จาก",
    privacy: "ความเป็นส่วนตัว",
    terms: "ข้อตกลง",
    support: "ช่วยเหลือ",
    footer: "© 2026 AIIONShare • ไม่ต้องมีบัญชี แค่มีชิบะ",
    selectFileError: "กรุณาเลือกไฟล์และใส่รหัสผู้รับ!",
    networkError: "เกิดข้อผิดพลาดทางเครือข่าย เซิร์ฟเวอร์ทำงานอยู่หรือไม่?",
    newFile: "ได้รับไฟล์ใหม่!",
    newFileBody: "ส่งไฟล์ให้คุณ",
    theme: "ธีม",
    language: "ภาษา"
  }
};

export default function App() {
  const [myId, setMyId] = useState<string>("");
  const [recipientId, setRecipientId] = useState<string>("");
  const [files, setFiles] = useState<FileData[]>([]);
  const [uploading, setUploading] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [connected, setConnected] = useState<boolean>(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  
  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem('theme') as Theme) || 'default');
  const [lang, setLang] = useState<Language>(() => (localStorage.getItem('lang') as Language) || 'th');

  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const t = translations[lang];

  // Initialize ID
  useEffect(() => {
    let id = localStorage.getItem("puffin_id");
    if (!id) {
      id = nanoid(6).toUpperCase();
      localStorage.setItem("puffin_id", id);
    }
    setMyId(id);
  }, []);

  // Theme effect
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  // Language effect
  useEffect(() => {
    localStorage.setItem('lang', lang);
  }, [lang]);

  // WebSocket Connection
  const connectWebSocket = useCallback(() => {
    if (!myId) return;

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}`;
    const socket = new WebSocket(wsUrl);

    socket.onopen = () => {
      console.log("Connected to Shiba Server");
      setConnected(true);
      socket.send(JSON.stringify({ type: "register", id: myId }));
      
      const pingInterval = setInterval(() => {
        if (socket.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify({ type: "ping" }));
        }
      }, 30000);

      socket.onclose = () => {
        clearInterval(pingInterval);
        setConnected(false);
        console.log("Disconnected from Shiba Server, reconnecting...");
        reconnectTimeoutRef.current = setTimeout(connectWebSocket, 3000);
      };
    };

    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === "file_received") {
        setFiles(prev => [data.file, ...prev]);
        if ("Notification" in window && Notification.permission === "granted") {
          new Notification(t.newFile, {
            body: `${data.file.senderName} ${t.newFileBody} ${data.file.name}`,
            icon: "/favicon.ico"
          });
        }
      }
    };

    socket.onerror = (err) => {
      console.error("WebSocket error:", err);
      socket.close();
    };

    socketRef.current = socket;
  }, [myId, t]);

  useEffect(() => {
    connectWebSocket();
    return () => {
      if (socketRef.current) socketRef.current.close();
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
    };
  }, [connectWebSocket]);

  // Request notification permission
  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  const copyId = () => {
    navigator.clipboard.writeText(myId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
      setError(null);
    }
  };

  const sendFile = async () => {
    if (!selectedFile || !recipientId) {
      setError(t.selectFileError);
      return;
    }

    setUploading(true);
    setUploadProgress(0);

    const formData = new FormData();
    formData.append("file", selectedFile);
    formData.append("recipientId", recipientId.toUpperCase());
    formData.append("senderId", myId);
    formData.append("senderName", "Shiba User");

    try {
      const response = await fetch("/api/send", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (response.ok) {
        setSelectedFile(null);
        setRecipientId("");
        setUploadProgress(100);
        setTimeout(() => setUploading(false), 1000);
      } else {
        setError(data.error || "Failed to send file");
        setUploading(false);
      }
    } catch (err) {
      setError(t.networkError);
      setUploading(false);
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  return (
    <div className="min-h-screen p-4 md:p-8 flex flex-col items-center max-w-4xl mx-auto">
      {/* Settings Bar */}
      <div className="w-full flex justify-end gap-4 mb-4">
        <div className="flex items-center gap-2 glass-card px-3 py-2 border-none shadow-sm">
          <Languages size={16} className="text-slate-400" />
          <select 
            value={lang} 
            onChange={(e) => setLang(e.target.value as Language)}
            className="bg-transparent text-xs font-bold focus:outline-none cursor-pointer"
          >
            <option value="th">ไทย</option>
            <option value="en">English</option>
          </select>
        </div>
        
        <div className="flex items-center gap-2 glass-card px-3 py-2 border-none shadow-sm">
          <Palette size={16} className="text-slate-400" />
          <div className="flex gap-1">
            {(['default', 'pink', 'blue', 'dark'] as Theme[]).map((t) => (
              <button
                key={t}
                onClick={() => setTheme(t)}
                className={cn(
                  "w-4 h-4 rounded-full border border-white/50 transition-transform hover:scale-125",
                  t === 'default' && "bg-shiba-yellow",
                  t === 'pink' && "bg-shiba-pink",
                  t === 'blue' && "bg-shiba-blue",
                  t === 'dark' && "bg-slate-800",
                  theme === t && "scale-125 ring-2 ring-white"
                )}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Header */}
      <header className="w-full flex flex-col md:flex-row justify-between items-center mb-12 gap-6">
        <div className="flex items-center gap-3">
          <div className="w-16 h-16 bg-shiba-orange rounded-full flex items-center justify-center shadow-lg border-4 border-white">
            <Dog className="text-white w-10 h-10" />
          </div>
          <div>
            <h1 className="text-4xl font-display font-bold tracking-tight">{t.appName}</h1>
            <p className="opacity-60 font-medium">{t.tagline}</p>
          </div>
        </div>

        <div className="glass-card p-4 flex items-center gap-4 border-shiba-blue/30">
          <div className="flex flex-col">
            <span className="text-xs font-bold opacity-40 uppercase tracking-wider">{t.yourId}</span>
            <span className="text-2xl font-display font-bold text-shiba-orange tracking-widest">{myId}</span>
          </div>
          <button 
            onClick={copyId}
            className={cn(
              "puffin-btn p-3 bg-shiba-orange text-white hover:bg-shiba-orange/80",
              copied && "bg-shiba-green"
            )}
          >
            {copied ? <Check size={20} /> : <Copy size={20} />}
          </button>
        </div>
      </header>

      <main className="w-full grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Send Section */}
        <section className="flex flex-col gap-6">
          <div className="glass-card p-8 flex flex-col gap-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <Share2 size={80} />
            </div>
            
            <h2 className="text-2xl font-display font-bold flex items-center gap-2">
              <Send className="text-shiba-orange" /> {t.sendAFile}
            </h2>

            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold opacity-50 ml-1">{t.recipientId}</label>
              <input 
                type="text" 
                placeholder={t.enterId}
                className="puffin-input text-xl font-display tracking-widest uppercase"
                value={recipientId}
                onChange={(e) => setRecipientId(e.target.value)}
              />
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold opacity-50 ml-1">{t.chooseFile}</label>
              <div 
                className={cn(
                  "border-4 border-dashed rounded-3xl p-8 flex flex-col items-center justify-center gap-3 transition-all cursor-pointer",
                  selectedFile ? "border-shiba-green bg-shiba-green/5" : "border-shiba-blue/30 hover:border-shiba-blue bg-white/5"
                )}
                onClick={() => document.getElementById("file-input")?.click()}
              >
                <input 
                  id="file-input"
                  type="file" 
                  className="hidden" 
                  onChange={handleFileChange}
                />
                {selectedFile ? (
                  <>
                    <FileText className="text-shiba-green w-12 h-12" />
                    <div className="text-center">
                      <p className="font-bold truncate max-w-[200px]">{selectedFile.name}</p>
                      <p className="text-xs opacity-50">{formatSize(selectedFile.size)}</p>
                    </div>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedFile(null);
                      }}
                      className="opacity-40 hover:text-red-500"
                    >
                      <X size={16} />
                    </button>
                  </>
                ) : (
                  <>
                    <Upload className="text-shiba-blue w-12 h-12" />
                    <p className="font-bold opacity-40">{t.clickToPick}</p>
                  </>
                )}
              </div>
            </div>

            {error && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-red-500/10 text-red-500 p-4 rounded-2xl flex items-center gap-3 text-sm font-bold"
              >
                <AlertCircle size={18} /> {error}
              </motion.div>
            )}

            <button 
              disabled={uploading || !selectedFile || !recipientId}
              onClick={sendFile}
              className={cn(
                "puffin-btn w-full py-4 text-white text-xl flex items-center justify-center gap-3",
                uploading ? "bg-slate-300" : "bg-shiba-orange hover:bg-shiba-orange/90"
              )}
            >
              {uploading ? (
                <div className="flex items-center gap-3">
                  <div className="w-6 h-6 border-4 border-white border-t-transparent rounded-full animate-spin" />
                  {t.sending}
                </div>
              ) : (
                <>
                  <Send size={24} /> {t.flyAway}
                </>
              )}
            </button>

            {uploading && (
              <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden mt-2">
                <motion.div 
                  className="bg-shiba-orange h-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${uploadProgress}%` }}
                />
              </div>
            )}
          </div>

          {/* Status */}
          <div className="glass-card p-4 flex items-center justify-between border-shiba-blue/10">
            <div className="flex items-center gap-2">
              <div className={cn("w-3 h-3 rounded-full", connected ? "bg-shiba-green animate-pulse" : "bg-red-400")} />
              <span className="text-sm font-bold opacity-50">
                {connected ? t.connected : t.connecting}
              </span>
            </div>
            <Cloud className="opacity-20" size={20} />
          </div>
        </section>

        {/* Receive Section */}
        <section className="flex flex-col gap-6">
          <div className="glass-card p-8 flex flex-col gap-6 min-h-[500px]">
            <h2 className="text-2xl font-display font-bold flex items-center gap-2">
              <Download className="text-shiba-blue" /> {t.yourNest}
            </h2>

            <div className="flex-1 flex flex-col gap-4">
              <AnimatePresence mode="popLayout">
                {files.length === 0 ? (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex-1 flex flex-col items-center justify-center text-center opacity-30 py-12"
                  >
                    <Dog size={80} className="mb-4" />
                    <p className="font-bold text-xl">{t.emptyNest}</p>
                    <p className="text-sm">{t.shareIdHint}</p>
                  </motion.div>
                ) : (
                  files.map((file) => (
                    <motion.div 
                      key={file.id}
                      layout
                      initial={{ opacity: 0, scale: 0.9, y: 20 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="bg-white/10 border-4 border-shiba-blue/10 rounded-3xl p-4 flex items-center gap-4 hover:border-shiba-blue/30 transition-all shadow-sm group"
                    >
                      <div className="w-12 h-12 bg-shiba-blue/10 rounded-2xl flex items-center justify-center text-shiba-blue">
                        <FileText size={24} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold truncate">{file.name}</p>
                        <p className="text-xs opacity-50 font-bold">
                          {t.from}: {file.senderName} • {formatSize(file.size)}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <a 
                          href={file.url} 
                          download={file.name}
                          className="p-3 bg-shiba-blue text-white rounded-xl hover:bg-shiba-blue/80 transition-all"
                        >
                          <Download size={18} />
                        </a>
                        <button 
                          onClick={() => setFiles(prev => prev.filter(f => f.id !== file.id))}
                          className="p-3 bg-red-500/10 text-red-400 rounded-xl hover:bg-red-500/20 transition-all"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="glass-card p-6 bg-shiba-purple/10 border-shiba-purple/30">
            <h3 className="font-bold text-shiba-purple mb-2 flex items-center gap-2">
              <AlertCircle size={16} /> {t.howItWorks}
            </h3>
            <div className="text-sm opacity-70 leading-relaxed">
              <p>{t.step1}</p>
              <p>{t.step2}</p>
              <p>{t.step3}</p>
            </div>
          </div>
        </section>
      </main>

      <footer className="mt-12 opacity-40 text-sm font-bold flex flex-col items-center gap-2">
        <p>{t.footer}</p>
        <div className="flex gap-4">
          <span className="hover:text-shiba-blue cursor-pointer">{t.privacy}</span>
          <span className="hover:text-shiba-blue cursor-pointer">{t.terms}</span>
          <span className="hover:text-shiba-blue cursor-pointer">{t.support}</span>
        </div>
        <div className="flex items-center gap-1 mt-2">
          <span>Made with</span> <Heart size={12} className="text-red-400 fill-red-400" /> <span>by AIION</span>
        </div>
      </footer>
    </div>
  );
}
