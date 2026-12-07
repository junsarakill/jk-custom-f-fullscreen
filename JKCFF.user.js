// ==UserScript==
// @name         f-fullscreen-hotkey
// @namespace    http://tampermonkey.net/
// @version      3.2
// @description  지정된 사이트에서 F키로 브라우저 표준 전체화면
// @author       JKAKK
// @match        http://*/*
// @match        https://*/*
// @updateURL    https://raw.githubusercontent.com/junsarakill/jk-custom-f-fullscreen/main/JKCFF.user.js
// @downloadURL  https://raw.githubusercontent.com/junsarakill/jk-custom-f-fullscreen/main/JKCFF.user.js
// @grant        GM_registerMenuCommand
// @grant        GM_setValue
// @grant        GM_getValue
// @noframes
// @run-at       document-start
// ==/UserScript==

(function()
{
    'use strict';

    const STORAGE_KEY = 'allowed_domains';
    const DEFAULT_DOMAINS = ['holodex.net', 'chzzk.naver.com'];

    let isProcessing = false;

    const CURRENT_HOST = window.location.hostname;
    const ALLOW_DOMAINS = getSavedDomains();

    // 최상위 글로벌 캡처링 등록
    const captureOptions = { capture: true, passive: false };

    function getSavedDomains()
    {
        return GM_getValue(STORAGE_KEY, DEFAULT_DOMAINS);
    }

    function checkCurDomain()
    {
        return ALLOW_DOMAINS.some(domain => CURRENT_HOST.includes(domain));
    }

    function registerMenuCommands()
    {
        const IS_ALLOW = checkCurDomain()

        if (IS_ALLOW)
        {
            GM_registerMenuCommand(`❌ 현재 사이트(${CURRENT_HOST}) 비활성화`, () => {
                const UPDATED = ALLOW_DOMAINS.filter(d => !CURRENT_HOST.includes(d));
                GM_setValue(STORAGE_KEY, UPDATED);

                alert(`[${CURRENT_HOST}] 사이트가 해제되었습니다.\n페이지를 새로고침합니다.`);
                window.location.reload();
            });
        }
        else
        {
            GM_registerMenuCommand(`✅ 현재 사이트(${CURRENT_HOST}) 적용 추가`, () => {
                if (!ALLOW_DOMAINS.includes(CURRENT_HOST))
                {
                    ALLOW_DOMAINS.push(CURRENT_HOST);
                    GM_setValue(STORAGE_KEY, ALLOW_DOMAINS);

                    alert(`[${CURRENT_HOST}] 사이트가 추가되었습니다.\n페이지를 새로고침합니다.`);
                    window.location.reload();
                }
            });
        }
    }

    /**
     * 브라우저 표준 전체화면 토글 (F11 효과)
     */
    function toggleStandardFullscreen()
    {
        if (document.activeElement 
        && document.activeElement !== document.body)
            document.activeElement.blur();

        const IS_FULLSCREEN = document.fullscreenElement || document.webkitFullscreenElement;

        if (!IS_FULLSCREEN)
        {
            const DOC_ELM = document.documentElement;
            if (DOC_ELM.requestFullscreen)
                DOC_ELM.requestFullscreen();
            else if (DOC_ELM.webkitRequestFullscreen)
                DOC_ELM.webkitRequestFullscreen();
        }
        else
        {
            if (document.exitFullscreen)
                document.exitFullscreen();
            else if (document.webkitExitFullscreen)
                document.webkitExitFullscreen();
        }
    }

    /**
     * 입력 폼 요소인지 확인
     */
    function checkInputElement(target)
    {
        if (!target)
            return false;

        const TAG_NAME = target.tagName ? target.tagName.toUpperCase() : '';

        return TAG_NAME === 'INPUT' || TAG_NAME === 'TEXTAREA' || target.isContentEditable;
    }

    /**
     * F키 입력 처리 함수
     */
    function handleGlobalFKey(event)
    {
        if (checkInputElement(event.target))
            return;

        if (event.key === 'f'
        || event.key === 'F'
        || event.keyCode === 70)
        {
            event.preventDefault();
            event.stopPropagation();
            event.stopImmediatePropagation();

            if (event.type === 'keydown' && !isProcessing)
            {
                isProcessing = true;
                toggleStandardFullscreen();

                setTimeout(() =>
                {
                    isProcessing = false;
                }, 200);
            }
        }
    }

    /**
     * 화살표 키 유튜브 포커스 처리
     */
    function focusActivePlayer(event)
    {
        if (checkInputElement(event.target))
            return;

        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight')
        {
            const IFRAMES = document.querySelectorAll('iframe');
            IFRAMES.forEach(iframe =>
            {
                if (iframe.src && iframe.src.includes('youtube.com/embed'))
                    iframe.contentWindow.focus();
            });
        }
    }

    function blockEventListener(type, listener, options)
    {
        if (type === 'keydown' || type === 'keyup' || type === 'keypress')
        {
            const wrappedListener = function(event)
            {
                if (!checkInputElement(event.target)
                    && (event.key === 'f' || event.key === 'F' || event.keyCode === 70))
                {
                    handleGlobalFKey(event);
                    return;
                }

                if (typeof listener === 'function')
                    return listener.call(this, event);
                else if (listener && typeof listener.handleEvent === 'function')
                    return listener.handleEvent(event);
            };

            return ORIGINAL_ADD_EVENT_LISTENER.call(this, type, wrappedListener, options);
        }

        return ORIGINAL_ADD_EVENT_LISTENER.call(this, type, listener, options);
    };

    // MARK: 실행 영역
    if (document.readyState === 'loading')
        document.addEventListener('DOMContentLoaded', registerMenuCommands);
    else
        registerMenuCommands();

    if (!checkCurDomain())
        return;

    /**
     * ;FIXME 비작동
     * https://gemini.google.com/app/0ddc629d686bbf9a?hl=ko
     * 이벤트 수신기 차단 및 가로채기 (원천 봉쇄)
     */
    const ORIGINAL_ADD_EVENT_LISTENER = EventTarget.prototype.addEventListener;
    EventTarget.prototype.addEventListener = blockEventListener;

    window.addEventListener('keydown', handleGlobalFKey, captureOptions);
    window.addEventListener('keyup', handleGlobalFKey, captureOptions);
    window.addEventListener('keydown', focusActivePlayer, captureOptions);
})();