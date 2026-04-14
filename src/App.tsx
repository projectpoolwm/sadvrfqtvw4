import React, { useState, useEffect, useRef } from 'react';
import {
  Send,
  Paperclip,
  Mic,
  Search,
  User,
  LogOut,
  File,
  Play,
  Pause,
  X,
  Plus,
  MessageSquare,
  Phone,
  Video,
  MoreVertical,
  Smile,
  Check,
  CheckCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import socket from './lib/socket';

interface UserData {
  id: string;
  username: string;
  displayName: string;
  uniqueId: string;
}

interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  type: 'text' | 'file' | 'voice';
  fileUrl?: string;
  fileName?: string;
  timestamp: string;
}

export default function App() {
  const [user, setUser] = useState<UserData | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [activeChat, setActiveChat] = useState<UserData | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [contacts, setContacts] = useState<UserData[]>([]);
  const [searchId, setSearchId] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [error, setError] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Auth State
  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    if (savedUser && token) {
      const parsedUser = JSON.parse(savedUser);
      setUser(parsedUser);
      socket.emit('register', parsedUser.id);
    }
  }, [token]);

  // Socket Listeners
  useEffect(() => {
    if (!user) return;

    const handleReceiveMessage = (message: Message) => {
      if (activeChat && (message.senderId === activeChat.id || message.receiverId === activeChat.id)) {
        setMessages(prev => [...prev, message]);
      }
      if (!contacts.find(c => c.id === message.senderId) && message.senderId !== user.id) {
        // Fetch user info or just add to list if we have it
      }
    };

    const handleMessageSent = (message: Message) => {
      setMessages(prev => [...prev, message]);
    };

    socket.on('receive_message', handleReceiveMessage);
    socket.on('message_sent', handleMessageSent);

    return () => {
      socket.off('receive_message', handleReceiveMessage);
      socket.off('message_sent', handleMessageSent);
    };
  }, [user, activeChat, contacts]);

  // Fetch messages when active chat changes
  useEffect(() => {
    if (activeChat && token) {
      fetch(`/api/messages/${activeChat.id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      .then(res => res.json())
      .then(data => setMessages(data));
    }
  }, [activeChat, token]);

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData);

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      const result = await res.json();
      if (res.ok) {
        localStorage.setItem('token', result.token);
        localStorage.setItem('user', JSON.stringify(result.user));
        setToken(result.token);
        setUser(result.user);
        socket.emit('register', result.user.id);
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError('Connection error');
    }
  };

  const handleRegister = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData);

    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      const result = await res.json();
      if (res.ok) {
        setIsRegistering(false);
        setError('Registration successful! Please login.');
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError('Connection error');
    }
  };

  const handleSearch = async () => {
    if (!searchId) return;
    try {
      const res = await fetch(`/api/users/search/${searchId.toUpperCase()}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const result = await res.json();
      if (res.ok) {
        if (!contacts.find(c => c.id === result.id)) {
          setContacts(prev => [result, ...prev]);
        }
        setActiveChat(result);
        setSearchId('');
      } else {
        setError('User not found');
      }
    } catch (err) {
      setError('Search error');
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
    setActiveChat(null);
  };

  if (!user) {
    return (
      <div className="min-h-screen flex gradient-bg items-center justify-center p-4 bg-pattern relative overflow-hidden">
        {/* Фоновые декоративные элементы */}
        <div className="absolute top-[-10%] left-[-5%] w-96 h-96 bg-telegram-gradient-start/10 rounded-full blur-3xl" />
        <div className="absolute bottom-[-10%] right-[-5%] w-96 h-96 bg-telegram-gradient-end/10 rounded-full blur-3xl" />
        
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="glass-effect p-8 rounded-3xl shadow-2xl w-full max-w-md relative z-10 border border-white/10"
        >
          {/* Логотип и заголовок */}
          <div className="flex flex-col items-center mb-8">
            <motion.div 
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
              className="w-20 h-20 gradient-accent rounded-3xl flex items-center justify-center mb-4 shadow-xl rotate-3 hover:rotate-0 transition-transform duration-300"
            >
              <MessageSquare className="text-white w-10 h-10" />
            </motion.div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-telegram-gradient-start to-telegram-gradient-end bg-clip-text text-transparent">TeleClone</h1>
            <p className="text-text-secondary mt-2 text-center">Ваш персональный мессенджер</p>
          </div>

          {/* Форма */}
          <form onSubmit={isRegistering ? handleRegister : handleLogin} className="space-y-4">
            <AnimatePresence mode="wait">
              {isRegistering && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <label className="block text-sm font-medium text-text-secondary mb-1.5">Отображаемое имя</label>
                  <input 
                    name="displayName" 
                    type="text" 
                    required 
                    className="w-full px-4 py-3.5 rounded-xl input-glow outline-none transition-all placeholder:text-text-secondary/50" 
                    placeholder="Иван Иванов" 
                  />
                </motion.div>
              )}
            </AnimatePresence>
            
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1.5">Имя пользователя</label>
              <input 
                name="username" 
                type="text" 
                required 
                className="w-full px-4 py-3.5 rounded-xl input-glow outline-none transition-all placeholder:text-text-secondary/50" 
                placeholder="@username" 
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1.5">Пароль</label>
              <input 
                name="password" 
                type="password" 
                required 
                className="w-full px-4 py-3.5 rounded-xl input-glow outline-none transition-all placeholder:text-text-secondary/50" 
                placeholder="••••••••" 
              />
            </div>

            <AnimatePresence>
              {error && (
                <motion.p 
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-red-400 text-sm text-center bg-red-500/10 py-2 px-4 rounded-xl"
                >
                  {error}
                </motion.p>
              )}
            </AnimatePresence>

            <motion.button 
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="submit" 
              className="w-full gradient-accent text-white py-3.5 rounded-xl font-bold shadow-lg hover:shadow-xl transition-all text-base"
            >
              {isRegistering ? 'Создать аккаунт' : 'Войти'}
            </motion.button>
          </form>

          <div className="mt-6 text-center">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => { setIsRegistering(!isRegistering); setError(''); }}
              className="text-telegram-gradient-start font-medium hover:underline text-sm py-2"
            >
              {isRegistering ? 'Уже есть аккаунт? Войти' : 'Нет аккаунта? Зарегистрироваться'}
            </motion.button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="h-screen flex bg-bg-primary overflow-hidden">
      {/* Sidebar */}
      <div className="w-80 border-r border-white/5 flex flex-col bg-bg-secondary">
        {/* Header */}
        <div className="p-4 border-b border-white/5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 gradient-accent rounded-full flex items-center justify-center shadow-lg">
                <User className="text-white w-5 h-5" />
              </div>
              <div>
                <p className="font-semibold text-sm leading-none text-text-primary">{user.displayName}</p>
                <p className="text-xs text-text-secondary font-mono mt-1">@{user.uniqueId}</p>
              </div>
            </div>
            <motion.button 
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={logout} 
              className="p-2 text-text-secondary hover:text-red-400 transition-colors rounded-lg hover:bg-white/5"
            >
              <LogOut size={18} />
            </motion.button>
          </div>

          {/* Поиск */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary/50" size={16} />
            <input
              value={searchId}
              onChange={(e) => setSearchId(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="Поиск по ID..."
              className="w-full pl-10 pr-4 py-2.5 bg-surface rounded-xl text-sm outline-none input-glow transition-all placeholder:text-text-secondary/50"
            />
          </div>
        </div>

        {/* Список контактов */}
        <div className="flex-1 overflow-y-auto">
          {contacts.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-text-secondary/50 p-8 text-center">
              <div className="w-20 h-20 bg-surface rounded-full flex items-center justify-center mb-4">
                <Search size={40} className="opacity-30" />
              </div>
              <p className="text-sm">Найдите пользователя по уникальному ID, чтобы начать общение</p>
            </div>
          ) : (
            <div className="py-2">
              {contacts.map(contact => (
                <motion.button
                  key={contact.id}
                  whileHover={{ backgroundColor: 'rgba(255,255,255,0.05)' }}
                  onClick={() => setActiveChat(contact)}
                  className={`w-full p-4 flex items-center gap-3 transition-all border-b border-white/5 ${
                    activeChat?.id === contact.id 
                      ? 'bg-white/5 border-l-2 border-l-telegram-gradient-start' 
                      : 'border-l-2 border-l-transparent'
                  }`}
                >
                  <div className="w-12 h-12 gradient-accent rounded-full flex items-center justify-center flex-shrink-0 shadow-md">
                    <User className="text-white w-5 h-5" />
                  </div>
                  <div className="flex-1 text-left overflow-hidden">
                    <div className="flex justify-between items-center">
                      <p className="font-semibold text-sm truncate text-text-primary">{contact.displayName}</p>
                      <span className="text-[10px] text-text-secondary/70 font-mono">#{contact.uniqueId}</span>
                    </div>
                    <p className="text-xs text-text-secondary/60 truncate mt-0.5">Нажмите, чтобы начать чат</p>
                  </div>
                </motion.button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col bg-bg-primary bg-pattern relative">
        {activeChat ? (
          <>
            {/* Chat Header */}
            <div className="h-16 glass-effect flex items-center px-6 justify-between z-10">
              <div className="flex items-center gap-4">
                <div className="w-11 h-11 gradient-accent rounded-full flex items-center justify-center shadow-md">
                  <User className="text-white w-5 h-5" />
                </div>
                <div>
                  <p className="font-semibold leading-none text-text-primary">{activeChat.displayName}</p>
                  <p className="text-xs text-text-secondary/70 mt-1">в сети</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <motion.button 
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  className="p-2.5 text-text-secondary hover:text-telegram-gradient-start transition-colors rounded-lg hover:bg-white/5"
                >
                  <Phone size={18} />
                </motion.button>
                <motion.button 
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  className="p-2.5 text-text-secondary hover:text-telegram-gradient-start transition-colors rounded-lg hover:bg-white/5"
                >
                  <Video size={18} />
                </motion.button>
                <motion.button 
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  className="p-2.5 text-text-secondary hover:text-telegram-gradient-start transition-colors rounded-lg hover:bg-white/5"
                >
                  <MoreVertical size={18} />
                </motion.button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-3">
              <AnimatePresence>
                {messages.map((msg, i) => (
                  <MessageBubble key={msg.id || i} message={msg} isOwn={msg.senderId === user.id} />
                ))}
              </AnimatePresence>
              <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <InputArea
              receiverId={activeChat.id}
              senderId={user.id}
              token={token!}
            />
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-text-secondary/50 bg-pattern">
            <motion.div 
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="w-28 h-28 gradient-accent/20 rounded-full flex items-center justify-center mb-6"
            >
              <MessageSquare size={56} className="opacity-30" />
            </motion.div>
            <motion.p 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-lg font-medium"
            >
              Выберите чат для начала общения
            </motion.p>
            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="text-sm mt-2 text-text-secondary/40"
            >
              Найдите пользователя по ID в боковой панели
            </motion.p>
          </div>
        )}
      </div>
    </div>
  );
}

function MessageBubble({ message, isOwn }: { message: Message, isOwn: boolean, key?: string | number }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}
    >
      <div className={isOwn ? 'chat-bubble-sent' : 'chat-bubble-received'}>
        {message.type === 'text' && <p className="text-sm leading-relaxed">{message.content}</p>}
        {message.type === 'file' && (
          <a href={message.fileUrl} target="_blank" rel="noreferrer" className="flex items-center gap-3 hover:opacity-80 transition-opacity p-2 rounded-lg bg-white/5">
            <div className="w-10 h-10 gradient-accent/20 rounded-lg flex items-center justify-center">
              <File size={18} className="text-telegram-gradient-start" />
            </div>
            <div className="overflow-hidden">
              <p className="truncate text-sm font-medium">{message.fileName}</p>
              <p className="text-[10px] opacity-60">Нажмите, чтобы открыть</p>
            </div>
          </a>
        )}
        {message.type === 'voice' && (
          <div className="flex items-center gap-3 min-w-[220px]">
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={togglePlay}
              className={`w-10 h-10 rounded-full flex items-center justify-center ${isOwn ? 'bg-white/20' : 'bg-telegram-gradient-start/20'}`}
            >
              {isPlaying ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
            </motion.button>
            <div className="flex-1 h-1.5 bg-current opacity-20 rounded-full relative overflow-hidden">
              <motion.div 
                className={`absolute inset-y-0 left-0 rounded-full ${isOwn ? 'bg-white/40' : 'bg-telegram-gradient-start/40'}`}
                animate={{ width: isPlaying ? '100%' : '0%' }}
                transition={{ duration: 10, ease: "linear" }}
              />
            </div>
            <audio
              ref={audioRef}
              src={message.fileUrl}
              onEnded={() => setIsPlaying(false)}
              className="hidden"
            />
          </div>
        )}
      </div>
      <div className={`flex items-center gap-1.5 mt-1.5 ${isOwn ? 'self-end' : 'self-start'}`}>
        <span className="text-[10px] text-text-secondary/50 px-1">
          {formatTime(message.timestamp)}
        </span>
        {isOwn && (
          <CheckCheck size={12} className="text-telegram-gradient-start/70" />
        )}
      </div>
    </motion.div>
  );
}

function InputArea({ receiverId, senderId, token }: { receiverId: string, senderId: string, token: string }) {
  const [text, setText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const mediaRecorder = useRef<MediaRecorder | null>(null);
  const audioChunks = useRef<Blob[]>([]);
  const timerRef = useRef<any>(null);

  const handleSend = () => {
    if (!text.trim()) return;
    socket.emit('send_message', {
      senderId,
      receiverId,
      content: text,
      type: 'text'
    });
    setText('');
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });
      const result = await res.json();
      if (res.ok) {
        socket.emit('send_message', {
          senderId,
          receiverId,
          type: 'file',
          fileUrl: result.fileUrl,
          fileName: result.fileName
        });
      }
    } catch (err) {
      console.error('Upload failed', err);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorder.current = new MediaRecorder(stream);
      audioChunks.current = [];

      mediaRecorder.current.ondataavailable = (e) => {
        audioChunks.current.push(e.data);
      };

      mediaRecorder.current.onstop = async () => {
        const audioBlob = new Blob(audioChunks.current, { type: 'audio/webm' });
        const file = new File([audioBlob], 'voice_message.webm', { type: 'audio/webm' });

        const formData = new FormData();
        formData.append('file', file);

        const res = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` },
          body: formData
        });
        const result = await res.json();
        if (res.ok) {
          socket.emit('send_message', {
            senderId,
            receiverId,
            type: 'voice',
            fileUrl: result.fileUrl,
            fileName: 'Voice Message'
          });
        }
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.current.start();
      setIsRecording(true);
      setRecordingTime(0);
      timerRef.current = setInterval(() => setRecordingTime(prev => prev + 1), 1000);
    } catch (err) {
      console.error('Microphone access denied', err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorder.current && isRecording) {
      mediaRecorder.current.stop();
      setIsRecording(false);
      clearInterval(timerRef.current);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="p-4 glass-effect border-t border-white/5">
      <div className="max-w-4xl mx-auto flex items-end gap-3">
        <div className="flex-1 bg-surface rounded-2xl flex items-end gap-2 border border-white/5 focus-within:border-telegram-gradient-start/30 transition-colors">
          <label className="p-3 text-text-secondary/50 hover:text-telegram-gradient-start cursor-pointer transition-colors">
            <Paperclip size={20} />
            <input type="file" className="hidden" onChange={handleFileUpload} />
          </label>

          {isRecording ? (
            <div className="flex-1 py-3 px-2 flex items-center justify-between text-red-400 font-medium">
              <div className="flex items-center gap-3">
                <motion.div 
                  animate={{ scale: [1, 1.2, 1] }}
                  transition={{ repeat: Infinity, duration: 1 }}
                  className="w-2.5 h-2.5 bg-red-400 rounded-full" 
                />
                <span className="text-sm">Запись... {Math.floor(recordingTime / 60)}:{(recordingTime % 60).toString().padStart(2, '0')}</span>
              </div>
              <motion.button 
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={stopRecording} 
                className="text-text-secondary/50 hover:text-red-400"
              >
                <X size={18} />
              </motion.button>
            </div>
          ) : (
            <textarea
              rows={1}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Напишите сообщение..."
              className="flex-1 bg-transparent border-none outline-none py-3 px-1 resize-none max-h-32 text-sm placeholder:text-text-secondary/40"
            />
          )}
          
          {!isRecording && text.trim() && (
            <motion.button 
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="p-3 text-text-secondary/50 hover:text-telegram-gradient-start transition-colors"
            >
              <Smile size={20} />
            </motion.button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {text.trim() ? (
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={handleSend}
              className="w-12 h-12 gradient-accent text-white rounded-full flex items-center justify-center shadow-lg"
            >
              <Send size={20} />
            </motion.button>
          ) : (
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onMouseDown={startRecording}
              onMouseUp={stopRecording}
              className={`w-12 h-12 rounded-full flex items-center justify-center shadow-lg transition-all ${
                isRecording 
                  ? 'bg-red-500 text-white scale-110' 
                  : 'gradient-accent text-white hover:shadow-xl'
              }`}
            >
              <Mic size={20} />
            </motion.button>
          )}
        </div>
      </div>
    </div>
  );
}
