import React, { useState, useRef, useEffect } from 'react';
import { useDiscord } from '../context/DiscordContext.jsx';
import '../index.css';
import axios from 'axios';
import NoServerWelcome from './NoServerWelcome.jsx';
import CreateServerModal from './CreateServerModal.jsx';

const MemberListModal = ({ members, onClose }) => (
    <div className="discord-modal-overlay">
        <div className="discord-modal-content" style={{ width: '300px', height: '400px' }}>
            <h3>채널 참가 멤버 ({members.length})</h3>
            <div style={{ overflowY: 'auto', marginTop: '15px' }}>
                {members.map(member => (
                    <div key={member.id} style={{ padding: '8px', borderBottom: '1px solid #202225', display: 'flex', alignItems: 'center' }}>
                        <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: member.status === 'online' ? 'var(--green-default)' : '#96989c', marginRight: '10px' }}></span>
                        {member.username}
                    </div>
                ))}
            </div>
            <button onClick={onClose} className="modal-button secondary" style={{ marginTop: '15px' }}>닫기</button>
        </div>
    </div>
);

const SearchModal = ({ onClose }) => (
    <div className="discord-modal-overlay">
        <div className="discord-modal-content" style={{ width: '400px' }}>
            <h3>채널 검색</h3>
            <input type="text" placeholder="메시지 검색..." className="modal-input" />
            <div style={{ marginTop: '10px', color: '#b9bbbe' }}>* 기존 채널방에서 검색 가능 (UI 구현)</div>
            <button onClick={onClose} className="modal-button secondary" style={{ marginTop: '15px' }}>닫기</button>
        </div>
    </div>
);

const MessageContextMenu = ({ position, message, onClose }) => {
    const menuItems = [
        "답장", "전달", /*"스레드 만들기",*/ "텍스트 복사하기", "읽지 않음으로 표시", // 스레드 만들기는 아래로 이동
        "메세지 고정하기", "메세지 보내기", "멘션", "메세지 링크 복사"
    ];

    return (
        <div className="context-menu-wrapper" style={{ top: position.y, left: position.x }} onMouseLeave={onClose}>
            {menuItems.map((item, index) => (
                <div
                    key={index}
                    className="context-menu-item"
                    onClick={() => { console.log(`[UI] 메시지 메뉴: "${item}" 선택됨`); onClose(); }}
                >
                    {item}
                </div>
            ))}
            <div className="context-menu-divider"></div>
            <div
                className="context-menu-item"
                style={{ color: 'red' }}
                onClick={() => { console.log('[UI] 신고하기'); onClose(); }}
            >
                신고하기
            </div>
            <div
                className="context-menu-item"
                style={{ color: 'red' }}
                onClick={() => { console.log('[UI] 메시지 삭제하기'); onClose(); }}
            >
                메세지 삭제하기
            </div>
        </div>
    );
};

const AiMessageAssistantMenu = ({ text, position, onApply, onClose, onAction }) => {
    const [isLoading, setIsLoading] = useState(false);
    const [suggestion, setSuggestion] = useState('');

    const handleActionClick = async (action) => {
        setIsLoading(true);
        setSuggestion('');
        try {
            // 백엔드 API 호출
            const response = await axios.post('/api/ai/assist-message', { text, action });
            setSuggestion(response.data.suggestion);
        } catch (error) {
            console.error("AI 메시지 어시스턴트 오류:", error);
            alert("AI 어시스턴트 요청에 실패했습니다.");
        } finally {
            setIsLoading(false);
        }
    };

    const actions = [
        { id: 'improve', label: '문장 다듬기 ✍️' },
        { id: 'formal', label: '격식있게 👔' },
        { id: 'casual', label: '친근하게 👋' },
        { id: 'summarize', label: '짧게 줄이기 ⚡' },
    ];

    return (
        <div className="context-menu-wrapper" style={{ ...position, minWidth: '220px' }} onMouseLeave={onClose}>
            <div style={{ padding: '8px 12px', fontSize: '12px', color: '#b9bbbe', borderBottom: '1px solid #40444b' }}>AI 어시스턴트</div>
            {suggestion ? (
                <div style={{ padding: '12px' }}>
                    <p style={{ margin: '0 0 10px 0', fontSize: '14px', whiteSpace: 'pre-wrap', maxHeight: '150px', overflowY: 'auto' }}>{suggestion}</p>
                    <button onClick={() => onApply(suggestion)} className="modal-button primary" style={{ width: '100%', padding: '8px' }}>적용하기</button>
                </div>
            ) : (
                isLoading ? (
                    <div style={{ padding: '20px', textAlign: 'center', color: '#b9bbbe' }}>생성 중...</div>
                ) : (
                    actions.map(action => (
                        <div
                            key={action.id}
                            className="context-menu-item"
                            onClick={() => handleActionClick(action.id)}
                        >
                            {action.label}
                        </div>
                    ))
                )
            )}
        </div>
    );
};


const MessageItem = ({ msg, emojis, onContextMenu }) => {
    const [isHovered, setIsHovered] = useState(false);
    const { content, attachment, sender } = msg;

    const handleAttachmentDownload = async (e) => {
        e.preventDefault();
        if (!attachment || !attachment.fileName) return;
        console.log(`다운로드 요청: ${attachment.fileName}`);
        try {
            const response = await axios.get(`/api/files/download/${attachment.fileName}`);
            const { downloadUrl } = response.data;
            if (downloadUrl) {
                window.location.href = downloadUrl;
            } else {
                 alert("다운로드 URL을 가져오지 못했습니다.");
            }
        } catch (error) {
            console.error("Download URL request error:", error);
            alert("파일 다운로드 중 오류가 발생했습니다.");
        }
    };

    const isAiAnalysisBot = sender?.username === 'AI 분석봇';
    const isAnalysisResult = isAiAnalysisBot && content && content.includes('분석 결과:');
    const messageKey = msg.id || `temp-${Math.random()}`;

    return (
        <div
            key={messageKey}
            className={`message-item-wrapper ${isAiAnalysisBot ? 'ai-bot-message' : ''}`}
            style={{ marginBottom: '16px', position: 'relative' }}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            onContextMenu={(e) => onContextMenu(e, msg)}
        >
            <div style={{ display: 'flex', alignItems: 'baseline' }}>
                <span style={{ fontWeight: 'bold', color: isAiAnalysisBot ? '#5865f2' : '#57f287', marginRight: '8px' }}>
                    {sender?.username || 'Unknown User'}
                </span>
                <span style={{ fontSize: '12px', color: '#b9bbbe', marginRight: '8px' }}>{msg.timestamp}</span>
            </div>

            {content && (
                isAnalysisResult ? (
                    <div className="ai-analysis-result-box">
                        <p style={{ marginTop: '4px', whiteSpace: 'pre-wrap' }}>{content}</p>
                    </div>
                ) : (
                    <p style={{ marginTop: '4px', whiteSpace: 'pre-wrap' }}>{content}</p>
                )
            )}

            {attachment && (
                <div className="chat-file-attachment">
                    <a
                        href="#"
                        onClick={handleAttachmentDownload}
                        title={`Download ${attachment.originalFileName}`}
                    >
                        📎 {attachment.originalFileName}
                    </a>
                </div>
            )}

            {isHovered && !isAiAnalysisBot && (
                <div className="message-hover-actions">
                    {(emojis || []).slice(0, 3).map((emoji, index) => (
                        <span key={index} className="hover-action-icon" title="이모지 반응 추가">
                            {emoji}
                        </span>
                    ))}
                    <span className="hover-action-icon" title="이모지 추가">😄</span>
                    <span
                        className="hover-action-icon"
                        title="메시지 옵션"
                        onClick={(e) => onContextMenu(e, msg)}
                    >
                        ...
                    </span>
                </div>
            )}
        </div>
    );
};


const FileUploadPreview = ({ file, onRemove }) => (
    <div className="file-upload-preview">
        <span>📎 {file.name}</span>
        <button onClick={onRemove} title="제거">✕</button>
    </div>
);

function ChatArea() {
  const {
      servers, currentChannel, messages, emojis, members,
      isAiSidebarOpen, setIsAiSidebarOpen, openThread,
      sendMessage,
  } = useDiscord();

  const [inputMessage, setInputMessage] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showCreateServerModal, setShowCreateServerModal] = useState(false);
  const [showMembersModal, setShowMembersModal] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [contextMenu, setContextMenu] = useState(null);
  const [assistantMenu, setAssistantMenu] = useState(null); // AI 어시스턴트 메뉴 상태
  const messagesEndRef = useRef(null);

  const [fileToUpload, setFileToUpload] = useState(null);
  const chatFileInputRef = useRef(null);
  const inputRef = useRef(null);
  const [isSending, setIsSending] = useState(false);

  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    console.log("[ChatArea] messages prop 변경 감지:", messages);
  }, [messages]);

  const closeContextMenu = () => setContextMenu(null);
  const closeAssistantMenu = () => setAssistantMenu(null);
  const handleEmojiSelect = (emoji) => setInputMessage(prev => prev + emoji);

  const handleContextMenu = (e, msg) => {
    e.preventDefault();
    setContextMenu({ msg, position: { x: e.clientX, y: e.clientY } });
  };
  
  const handleCreateThread = (message) => {
    if (!message) return;
    const threadInfo = {
        id: `thread-${message.id}-${Date.now()}`,
        title: `Re: ${message.content?.substring(0, 20) || '파일'}...`,
        startingMessageId: message.id
    };
    openThread(threadInfo);
    closeContextMenu();
  };

  const handleAssistantClick = () => {
    if (!inputMessage.trim()) {
        alert("AI의 도움을 받으려면 먼저 메시지를 입력해주세요.");
        return;
    }
    const inputRect = inputRef.current.getBoundingClientRect();
    setAssistantMenu({
        position: { top: inputRect.top - 20, left: inputRect.left },
    });
  };

  const applyAssistantSuggestion = (suggestion) => {
      setInputMessage(suggestion);
      closeAssistantMenu();
  };

  const handleChatFileSelect = (e) => {
    if (e.target.files && e.target.files[0]) {
        setFileToUpload(e.target.files[0]);
        inputRef.current?.focus();
    }
    e.target.value = null;
  };

  const handleSend = async () => {
    if (!inputMessage.trim() && !fileToUpload) return;
    if (isSending) return;
    setIsSending(true);
    let uploadedFileInfo = null;
    if (fileToUpload) {
        try {
            const urlResponse = await axios.post('/api/files/upload-url', { fileName: fileToUpload.name });
            const { uploadUrl, objectName } = urlResponse.data;
            if (!uploadUrl || !objectName) throw new Error("업로드 URL을 받지 못했습니다.");
            await axios.put(uploadUrl, fileToUpload, { headers: { 'Content-Type': fileToUpload.type || 'application/octet-stream' } });
            uploadedFileInfo = { objectName: objectName, originalFileName: fileToUpload.name };
        } catch (error) {
            console.error("[ChatArea] File Upload Error:", error);
            alert(`파일 업로드 실패: ${error.message}`);
            setIsSending(false);
            return;
        }
    }

    try {
        // 컨텍스트의 sendMessage를 호출하여 웹소켓으로 메시지 발행 (수정됨)
        sendMessage(inputMessage.trim() || null, uploadedFileInfo);
        setInputMessage('');
        setFileToUpload(null);
    } catch (error) {
        console.error("[ChatArea] Error sending message via WebSocket:", error);
        alert("메시지 전송에 실패했습니다.");
    } finally {
        setIsSending(false);
        inputRef.current?.focus();
    }
  };

  const handleDragOver = (e) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = (e) => { e.preventDefault(); setIsDragging(false); };
  const handleDrop = (e) => {
      e.preventDefault();
      setIsDragging(false);
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          setFileToUpload(e.dataTransfer.files[0]);
          inputRef.current?.focus();
          e.dataTransfer.clearData();
      }
  };

  if (!servers || servers.length === 0) {
      return (
          <div className="chat-area">
              <NoServerWelcome
                  onCreate={() => setShowCreateServerModal(true)}
                  onJoin={() => alert('기능 구현중입니다.')}
              />
              {showCreateServerModal && (
                  <CreateServerModal onClose={() => setShowCreateServerModal(false)} />
              )}
          </div>
      );
  }

  if (!currentChannel || currentChannel.type !== 'TEXT') {
    return ( <div className="chat-area" style={{ justifyContent: 'center', alignItems: 'center', fontSize: '20px', color: '#96989c' }}>텍스트 채널을 선택해주세요.</div> );
  }

  console.log("[ChatArea] Rendering with messages:", messages);

  return (
    <div className="chat-area" onDragOver={handleDragOver} >
      {isDragging && ( <div className="drag-drop-overlay" onDragLeave={handleDragLeave} onDrop={handleDrop}> <div>파일을 드롭하여 업로드하세요</div> </div> )}
      {showMembersModal && <MemberListModal members={members} onClose={() => setShowMembersModal(false)} />}
      {showSearchModal && <SearchModal onClose={() => setShowSearchModal(false)} />}
      {assistantMenu && (
        <AiMessageAssistantMenu
            text={inputMessage}
            position={assistantMenu.position}
            onApply={applyAssistantSuggestion}
            onClose={closeAssistantMenu}
        />
      )}
      {contextMenu && (
          <MessageContextMenu
              position={contextMenu.position}
              message={contextMenu.msg}
              onClose={closeContextMenu}
          />
      )}
      <div className="chat-header">
        <div className="chat-header-channel-name">
          <span className="chat-header-channel-icon">#</span>
          <span>{currentChannel.name}</span>
        </div>
        <div className="chat-header-actions">
          <button className="chat-header-button" title="스레드 만들기">
            <svg width="24" height="24" viewBox="0 0 24 24"><path fill="currentColor" d="M20 2H4C2.9 2 2 2.9 2 4V16C2 17.1 2.9 18 4 18H18L22 22V4C22 2.9 21.1 2 20 2ZM20 16H4V4H20V16Z"></path></svg>
          </button>
          <button className="chat-header-button" title="알림 설정">
            <svg width="24" height="24" viewBox="0 0 24 24"><path fill="currentColor" d="M12 22C13.1 22 14 21.1 14 20H10C10 21.1 10.9 22 12 22ZM18 16V11C18 7.93 16.36 5.36 13.5 4.68V4C13.5 3.17 12.83 2.5 12 2.5C11.17 2.5 10.5 3.17 10.5 4V4.68C7.64 5.36 6 7.93 6 11V16L4 18V19H20V18L18 16Z"></path></svg>
          </button>
          <button className="chat-header-button" title="채널 고정된 메시지">
            <svg width="24" height="24" viewBox="0 0 24 24"><path fill="currentColor" d="M17 3H7C5.9 3 5 3.9 5 5V21L12 18L19 21V5C19 3.9 18.1 3 17 3Z"></path></svg>
          </button>
          <button className="chat-header-button" title="멤버 목록 표시" onClick={() => setShowMembersModal(true)}>
            <svg width="24" height="24" viewBox="0 0 24 24"><path fill="currentColor" d="M16 17V19H2V17S2 13 9 13S16 17 16 17ZM12.5 7.5C12.5 9.43 10.93 11 9 11C7.07 11 5.5 9.43 5.5 7.5C5.5 5.57 7.07 4 9 4C10.93 4 12.5 5.57 12.5 7.5ZM16.5 17.5V19.5H22V17.5S22 13.5 18.5 13.5S16.5 17.5 16.5 17.5ZM15 7.5C15 9.43 13.43 11 11.5 11C9.57 11 8 9.43 8 7.5C8 5.57 9.57 4 11.5 4C13.43 4 15 5.57 15 7.5Z"></path></svg>
          </button>
          <button className="chat-header-button ai-button" onClick={() => setIsAiSidebarOpen(true)} title="AI 채팅/분석">
            <svg width="24" height="24" viewBox="0 0 24 24"><path fill="currentColor" d="M19 16.94V12.94C19.06 12.43 18.93 11.94 18.78 11.47L17.85 12.13C17.96 12.39 18.06 12.66 18.14 12.94C18.21 13.22 18.26 13.5 18.29 13.79L19.33 13.53C19.27 13.33 19.21 13.14 19.14 12.94ZM12 14C13.1 14 14 13.1 14 12C14 10.9 13.1 10 12 10C10.9 10 10 10.9 10 12C10 13.1 10.9 14 12 14ZM21.41 11.53L20.47 10.87C20.32 10.4 20.14 9.93 19.93 9.5L20.7 8.6C20.89 8.41 20.93 8.14 20.82 7.91L19.09 4.93C18.98 4.7 18.71 4.63 18.5 4.74L17.37 5.21C16.94 4.91 16.48 4.65 16 4.44L15.75 3.34C15.69 3.09 15.47 2.91 15.22 2.91H12.78C12.53 2.91 12.31 3.09 12.25 3.34L12 4.44C11.52 4.65 11.06 4.91 10.63 5.21L9.5 4.74C9.29 4.63 9.02 4.7 8.91 4.93L7.18 7.91C7.07 8.14 7.11 8.41 7.3 8.6L8.07 9.5C7.86 9.93 7.68 10.4 7.53 10.87L6.59 11.53C6.36 11.64 6.29 11.91 6.4 12.12L7.62 14.31C7.73 14.52 8 14.59 8.23 14.48L9.36 13.99C9.79 14.29 10.25 14.55 10.71 14.76L10.96 15.86C11.02 16.11 11.24 16.29 11.49 16.29H13.93C14.18 16.29 14.4 16.11 14.46 15.86L14.71 14.76C15.17 14.55 15.63 14.29 16.06 13.99L17.19 14.48C17.42 14.59 17.69 14.52 17.8 14.31L19.53 11.33C19.64 11.1 19.57 10.83 19.34 10.72L18.78 10.47C18.93 9.99 19.06 9.5 19.14 9C19.21 8.72 19.26 8.44 19.29 8.15L20.33 8.41C20.27 8.61 20.21 8.8 20.14 9C20.06 9.5 19.93 10 19.78 10.47L20.72 9.81C20.95 9.7 21.02 9.43 20.91 9.2L19.18 6.22C19.07 6 18.8 6.07 18.57 6.18L17.44 6.67C17.01 6.37 16.55 6.11 16.09 5.9L15.84 4.8C15.78 4.55 15.56 4.37 15.31 4.37H12.69C12.44 4.37 12.22 4.55 12.16 4.8L11.91 5.9C11.45 6.11 10.99 6.37 10.56 6.67L9.43 6.18C9.2 6.07 8.93 6 8.82 6.22L7.09 9.2C6.98 9.43 7.05 9.7 7.28 9.81L8.22 10.47C8.07 9.99 7.94 9.5 7.86 9C7.79 8.72 7.74 8.44 7.71 8.15L6.67 8.41C6.73 8.61 6.79 8.8 6.86 9C6.94 9.5 7.07 10 7.22 10.47L6.28 9.81C6.05 9.7 5.98 9.43 6.09 9.2L7.82 6.22C7.93 6 8.2 6.07 8.43 6.18L9.56 6.67C9.99 6.37 10.45 6.11 10.91 5.9L11.16 4.8C11.22 4.55 11.44 4.37 11.69 4.37H14.31C14.56 4.37 14.78 4.55 14.84 4.8L15.09 5.9C15.55 6.11 16.01 6.37 16.44 6.67L17.57 6.18C17.8 6.07 18.07 6 18.18 6.22L19.91 9.2C20.02 9.43 19.95 9.7 19.72 9.81L18.78 10.47C18.93 10.95 19.06 11.44 19.14 11.94C19.21 12.22 19.26 12.5 19.29 12.79L20.33 12.53C20.27 12.33 20.21 12.14 20.14 11.94Z"></path></svg>
          </button>
        </div>
      </div>

      <div className="message-list">
        {(messages || []).map((msg) => (
          <MessageItem key={msg.id || `temp-${Math.random()}`} msg={msg} emojis={emojis} onContextMenu={handleContextMenu} />
        ))}
        <div ref={messagesEndRef} />
      </div>

      {fileToUpload && ( <FileUploadPreview file={fileToUpload} onRemove={() => setFileToUpload(null)} /> )}

      <div className="message-input-area">
        <input type="file" ref={chatFileInputRef} style={{ display: 'none' }} onChange={handleChatFileSelect} />
        <div className="chat-actions">
            <span className="chat-action-button" title="파일 첨부" onClick={() => chatFileInputRef.current.click()} > + </span>
            <input ref={inputRef} type="text" placeholder={`#${currentChannel.name}에 메시지 보내기`} value={inputMessage} onChange={(e) => setInputMessage(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSend()} className="chat-actions-input" disabled={isSending}/>
            <span className="chat-action-button" title="AI 어시스턴트" onClick={handleAssistantClick} > ✨ </span>
            <span className="chat-action-button" title="이모지" onClick={() => setShowEmojiPicker(!showEmojiPicker)} > 😄 </span>
        </div>
      </div>
    </div>
  );
}

export default ChatArea;