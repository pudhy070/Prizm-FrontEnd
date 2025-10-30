import React, { useState } from 'react';
import { useDiscord } from '../context/DiscordContext.jsx';
import '../index.css';

const CreateServerModal = ({ onClose }) => {
    const { createWorkspace } = useDiscord();
    const [serverName, setServerName] = useState('');

    const handleCreate = () => {
        if (serverName.trim()) {
            createWorkspace(serverName);
            onClose();
        }
    };

    return (
        <div className="discord-modal-overlay" onClick={onClose}>
            <div className="discord-modal-content" style={{ width: '400px' }} onClick={(e) => e.stopPropagation()}>
                <h3>새로운 서버 생성하기</h3>
                <p className="settings-description" style={{ marginBottom: '15px' }}>
                    서버는 나와 친구들이 함께 어울리는 공간입니다. 서버를 만들고 대화를 시작해보세요.
                </p>
                <label htmlFor="server-name" className="settings-input-group-label">서버 이름</label>
                <input id="server-name" type="text" placeholder="서버 이름 입력" value={serverName} onChange={e => setServerName(e.target.value)} className="modal-input" />
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
                    <button onClick={onClose} className="modal-button secondary">취소</button>
                    <button onClick={handleCreate} className="modal-button primary">만들기</button>
                </div>
            </div>
        </div>
    );
};

export default CreateServerModal;