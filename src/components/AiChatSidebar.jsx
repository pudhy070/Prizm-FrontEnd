import React, { useState, useRef, useEffect } from 'react';
import { useDiscord } from '../context/DiscordContext.jsx';
import axios from 'axios';
import '../index.css';

const FileUploadPreview = ({ file, onRemove }) => (
    <div className="file-upload-preview ai-preview">
        <span>📎 {file.name}</span>
        <button onClick={onRemove} title="제거">✕</button>
    </div>
);

const AiChatSidebar = ({ onClose }) => {
  const { currentChannel } = useDiscord();
  const [chatMessages, setChatMessages] = useState([
    { role: 'assistant', content: 'AI 채팅/분석이 준비되었습니다. 파일을 올리거나 질문하세요.' }
  ]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const logEndRef = useRef(null);

  const [fileForAi, setFileForAi] = useState(null);
  const aiFileInputRef = useRef(null);
  const [isDraggingAi, setIsDraggingAi] = useState(false);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const addBotMessage = (content, role = 'assistant') => {
    const messageId = `ai-msg-${Date.now()}-${crypto.randomUUID()}`; // 고유 ID 생성
    setChatMessages(prev => [...prev, { id: messageId, role, content }]);
  };

  const handleAiFileSelect = (e) => {
    if (e.target.files && e.target.files[0]) {
        // AI 분석용이므로 PDF/TXT 외 다른 타입도 허용할지 결정 필요
        setFileForAi(e.target.files[0]);
        setInputText('');
        addBotMessage(`파일 '${e.target.files[0].name}' 첨부됨. 전송(Enter)하여 분석하세요.`);
    }
    e.target.value = null;
  };

  const handleSendChat = async () => {
    if (!inputText.trim() && !fileForAi) return;
    if (isLoading || !currentChannel) {
        if (!currentChannel) addBotMessage("⚠️ 현재 채널이 선택되지 않았습니다.");
        return;
    }

    setIsLoading(true);

    // --- 파일 분석 요청 ---
    if (fileForAi) {
        const fileToAnalyze = fileForAi;
        setFileForAi(null);
        addBotMessage(`⏳ '${fileToAnalyze.name}' 파일 분석을 시작합니다...`);

        const formData = new FormData();
        formData.append('file', fileToAnalyze); // Spring Boot의 @RequestParam("file")

        try {
            const response = await axios.post('/api/ai/analyze-file', formData, {
                 headers: { 'Content-Type': 'multipart/form-data' }
            });
            // FastAPI -> Spring Boot -> React (분석 결과 수신)
             addBotMessage(`📄 **'${fileToAnalyze.name}' 분석 결과:**\n\n${response.data.summary}`);

        } catch (error) {
            console.error("AI Direct File Analysis Error:", error);
            if (error.response && error.response.status === 404) {
                 addBotMessage(`❌ 파일을 찾을 수 없거나 분석 중 오류: ${fileToAnalyze.name}`);
            } else {
                 addBotMessage(`❌ '${fileToAnalyze.name}' 분석 중 오류가 발생했습니다.`);
            }
        } finally {
            setIsLoading(false);
        }

    // --- 텍스트 채팅 요청 ---
    } else {
        const userMessage = inputText.trim();
        setInputText('');
        const newUserMsgObj = { role: 'user', content: userMessage };
        setChatMessages(prev => [...prev, newUserMsgObj]);

        try {
            const response = await axios.post('/api/ai/chat', {
                channelId: currentChannel.id,
                message: userMessage,
            });
             addBotMessage(response.data.reply);
        } catch (error) {
            console.error("AI Chat Error:", error);
             addBotMessage('❌ 오류가 발생했습니다. 잠시 후 다시 시도해주세요.');
        } finally {
            setIsLoading(false);
        }
    }
  };

  // --- 드래그 앤 드롭 핸들러 추가 ---
  const handleAiDragOver = (e) => {
      e.preventDefault();
      setIsDraggingAi(true);
  };
  const handleAiDragLeave = (e) => {
      e.preventDefault();
      if (!e.currentTarget.contains(e.relatedTarget)) {
         setIsDraggingAi(false);
      }
  };
  const handleAiDrop = (e) => {
      e.preventDefault();
      setIsDraggingAi(false);
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          setFileForAi(e.dataTransfer.files[0]);
          setInputText(''); 
          addBotMessage(`파일 '${e.dataTransfer.files[0].name}' 첨부됨. 전송(Enter)하여 분석하세요.`);
          e.dataTransfer.clearData();
      }
  };

  return (
    <div
        className="ai-cli-sidebar"
        onDragOver={handleAiDragOver} 
    >
      {isDraggingAi && (
          <div
            className="drag-drop-overlay ai-drop-zone" 
            onDragLeave={handleAiDragLeave} 
            onDrop={handleAiDrop} 
          >
              <div>AI 분석용 파일을 드롭하세요</div>
          </div>
      )}

      <div style={{ padding: '15px', borderBottom: '1px solid #202225', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h4 style={{ margin: 0 }}>🤖 AI 채팅/분석</h4>
        <span style={{ cursor: 'pointer', fontSize: '20px' }} onClick={onClose}>✕</span>
      </div>

      <div className="ai-cli-log-area">
        {chatMessages.map((msg, index) => (
          <div key={msg.id || `msg-${index}`} className={`cli-message ${msg.role === 'user' ? 'user' : 'ai'}`}>
            <span className="cli-sender">{msg.role === 'user' ? 'You' : 'AI'}</span>
            <p className="cli-text">{msg.content}</p>
          </div>
        ))}
        {isLoading && (
          <div className="cli-message ai">
            <span className="cli-sender">AI</span>
            <p className="cli-text">생각 중...</p>
          </div>
        )}
        <div ref={logEndRef} />
      </div>

      {fileForAi && (
          <FileUploadPreview
              file={fileForAi}
              onRemove={() => setFileForAi(null)}
          />
      )}

      <input
        type="file"
        ref={aiFileInputRef}
        style={{ display: 'none' }}
        onChange={handleAiFileSelect}
      />

      <div className="message-input-area ai-input-area" style={{ padding: '10px', marginTop: 'auto' }}>
        <div className="chat-actions ai-actions">
            <span
                className="chat-action-button ai-upload-button"
                title="AI 분석용 파일 첨부"
                onClick={() => aiFileInputRef.current.click()}
            >
                +
            </span>
            <input
              type="text"
              placeholder="AI에게 질문 또는 파일 분석 요청..."
              className="message-input chat-actions-input ai-text-input"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendChat()}
              disabled={isLoading}
            />
        </div>
      </div>
    </div>
  );
};

export default AiChatSidebar; 