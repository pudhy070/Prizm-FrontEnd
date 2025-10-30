import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import '../index.css';

// ThreadMessageItem: 스레드 내 개별 메시지를 렌더링하는 컴포넌트
const ThreadMessageItem = ({ msg }) => {
    return (
        <div className="thread-message-item">
            <div className="thread-message-header">
                <span className="thread-message-sender">{msg.sender.username}</span>
                <span className="thread-message-timestamp">{msg.timestamp}</span>
            </div>
            <p className="thread-message-content">{msg.content}</p>
        </div>
    );
};

const ThreadSidebar = ({ threadId, threadTitle, onClose }) => {
  const [threadMessages, setThreadMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(false);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const logEndRef = useRef(null);

  const addThreadMessage = (newMessage) => {
    setThreadMessages(prev => {
        // 중복 추가 방지
        if (prev.find(msg => msg.id === newMessage.id)) {
            return prev;
        }
        return [...prev, newMessage];
    });
  };

  const fetchThreadMessages = async () => {
    if (!threadId) return;
    setIsFetching(true);
    try {
      const response = await axios.get(`/api/threads/${threadId}/messages`);
      setThreadMessages(response.data);
    } catch (error) {
      console.error("스레드 메시지 로딩 오류:", error);
      setThreadMessages([{
          id: 'err-load',
          sender: { username: 'System' },
          content: '메시지를 불러오는 데 실패했습니다.',
          timestamp: ''
      }]);
    } finally {
      setIsFetching(false);
    }
  };

  useEffect(() => {
    console.log(`스레드 사이드바 로드: ID=${threadId}, 제목=${threadTitle}`);
    fetchThreadMessages();
  }, [threadId, threadTitle]);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [threadMessages]);

  const handleSendThreadMessage = async () => {
    if (!inputText.trim() || isLoading) return;

    const messageContent = inputText.trim();
    const tempId = `temp-${Date.now()}`;
    const newMessage = {
      id: tempId,
      sender: { username: 'Me' }, // 실제 앱에서는 현재 사용자 정보 사용
      content: messageContent,
      timestamp: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
      isOptimistic: true, // 낙관적 업데이트 구분을 위한 플래그
    };

    addThreadMessage(newMessage); // UI에 먼저 메시지 추가
    setInputText('');
    setIsLoading(true);

    try {
      const payload = {
          threadId: threadId,
          content: messageContent,
      }
      const response = await axios.post('/api/threads/messages', payload);
      // 성공 시, 서버로부터 받은 실제 메시지로 교체 (WebSocket을 사용한다면 이 부분은 필요 없을 수 있음)
      setThreadMessages(prev => prev.map(msg => msg.id === tempId ? response.data : msg));
    } catch (error) {
        console.error("스레드 메시지 전송 오류:", error);
        setThreadMessages(prev => prev.filter(msg => msg.id !== tempId)); // 실패 시 낙관적 메시지 제거
        setInputText(messageContent); // 실패 시 입력했던 텍스트 복원        
    } finally {
        setIsLoading(false);
    }
  };

  const handleSummarizeThread = async () => {
      if (isSummarizing || threadMessages.length === 0) return;
      setIsSummarizing(true);
      const thinkingMessageId = `sum-think-${Date.now()}`;
      try {
        // AI 요약봇이 응답하는 것처럼 잠시 표시
        const thinkingMessage = {
              id: thinkingMessageId,
              sender: { username: 'AI 요약봇' },
              content: '스레드를 요약하는 중입니다... 🤔',
              timestamp: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
        };
        addThreadMessage(thinkingMessage);

        const response = await axios.post(`/api/ai/summarize-thread`, { threadId });
        const summaryMessage = response.data; // 백엔드는 요약 메시지 객체를 반환해야 함

        // '요약중' 메시지를 실제 요약 결과로 교체하거나, 새로 추가
        setThreadMessages(prev => [...prev.filter(m => m.id !== thinkingMessageId), summaryMessage]);

      } catch (error) {
          console.error("스레드 요약 오류:", error);
          alert("스레드 요약 실패");
          setThreadMessages(prev => prev.filter(m => m.id !== thinkingMessageId));
      } finally {
          setIsSummarizing(false);
      }
  };

  return (
    <div className="ai-cli-sidebar thread-sidebar">
      <div className="thread-sidebar-header">
        <div>
          <h4>🧵 {threadTitle || '스레드'}</h4>
          <span>#general-chat 에서 시작됨 (예시)</span>
        </div>
        <div>
            <button
                onClick={handleSummarizeThread}
                disabled={isSummarizing || threadMessages.length === 0}
                className="modal-button secondary"
                title="AI 스레드 요약"
            >
                {isSummarizing ? '요약중...' : 'AI 요약'}
            </button>
            <span style={{ cursor: 'pointer', fontSize: '20px' }} onClick={onClose} title="스레드 닫기">
                ✕
            </span>
        </div>
      </div>
      <div className="ai-cli-log-area thread-log-area">
        {isFetching ? (
            <div style={{textAlign: 'center', color: '#b9bbbe', fontSize: '12px'}}>메시지 로딩 중...</div>
        ) : threadMessages.map((msg) => (
          <ThreadMessageItem key={msg.id} msg={msg} />
        ))}
        {isLoading && (
            <div className="loading-indicator">전송 중...</div>
        )}
        <div ref={logEndRef} />
      </div>
      <div className="message-input-area ai-input-area">
        <div className="chat-actions ai-actions">
          <input
            type="text"
            placeholder={`'${threadTitle || '스레드'}'에 답장하기`}
            className="message-input chat-actions-input ai-text-input"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSendThreadMessage()}
            disabled={isLoading || isFetching}
          />
        </div>
      </div>
    </div>
  );
};

export default ThreadSidebar;