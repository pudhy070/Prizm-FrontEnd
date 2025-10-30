import React from 'react';
import '../index.css';

const NoServerWelcome = ({ onCreate, onJoin }) => {
    return (
        <div className="no-server-welcome">
            <h2 style={{ fontSize: '24px' }}>시작하기</h2>
            <p className="welcome-description">
                대화를 시작하려면 서버를 만들거나<br />
                기존 서버에 참여하세요.
            </p>
            <div className="welcome-actions">
                <button
                    className="modal-button primary large"
                    onClick={onCreate} // props로 받은 함수 실행
                >
                    새 서버 만들기
                </button>
                <button
                    className="modal-button secondary large"
                    onClick={onJoin} // props로 받은 함수 실행
                >
                    서버 참가하기
                </button>
            </div>
        </div>
    );
};

export default NoServerWelcome;