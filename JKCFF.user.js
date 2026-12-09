// ==UserScript==
// @name         f-fullscreen-hotkey
// @namespace    http://tampermonkey.net/
// @version      3.4
// @description  지정된 사이트에서 F키로 브라우저 표준 전체화면
// @author       JKAKK
// @match        http://*/*
// @match        https://*/*
// @updateURL    https://raw.githubusercontent.com/junsarakill/jk-custom-f-fullscreen/main/JKCFF.user.js
// @downloadURL  https://raw.githubusercontent.com/junsarakill/jk-custom-f-fullscreen/main/JKCFF.user.js
// @grant        GM_registerMenuCommand
// @grant        GM_setValue
// @grant        GM_getValue
// @run-at       document-start
// ==/UserScript==

(function()
{
    'use strict';

    const STORAGE_KEY = 'allowed_domains';
    const DEFAULT_DOMAINS = ['holodex.net', 'chzzk.naver.com'];

    const IS_DEBUG = false;

    let isProcessing = false;

    const CURRENT_HOST = window.location.hostname;
    const ALLOW_DOMAINS = getSavedDomains();

    // 최상위 글로벌 캡처링 등록
    const captureOptions = { capture: true, passive: false };

    function getSavedDomains()
    {
        return GM_getValue(STORAGE_KEY, DEFAULT_DOMAINS);
    }

    // 작동 혀용된 사이트 최초 실행 부분
    function beginPlay()
    {
        window.addEventListener('keydown', handleGlobalFKey, captureOptions);

        // 부모 페이지일때, 하위 임베드 에서 전체화면 요청 수신용
        window.addEventListener('message', function(event)
        {
            // XXX 잡다한 데이터 수신되서 보기 힘듬
            // log(`[MESSAGE] 수신: ${event.origin}`);
            // log(`[MESSAGE] 데이터: ${JSON.stringify(event.data)}`);

            if (event.origin !== 'https://www.youtube.com')
            {
                log(`[MESSAGE] 거부 - 허용되지 않은 출처: ${event.origin}`);
                return;
            }

            if (event.data?.type === 'GLOBAL_F_KEY')
            {
                log("[MESSAGE] GLOBAL_F_KEY 수신 성공");

                if (!isProcessing)
                {
                    isProcessing = true;

                    log("[FULLSCREEN] 부모 페이지 전체화면 전환 시작");

                    toggleStandardFullscreen();

                    setTimeout(() =>
                    {
                        isProcessing = false;
                        log("[FULLSCREEN] 처리 잠금 해제");
                    }, 200);
                }
                else
                    log("[FULLSCREEN] 무시 - 이미 처리 중");
            }
        });
    }

    /**
     * #### 작동 허용된 사이트인지 확인
     * @returns {void} - 
     */
    function checkAllowDomain()
    {
        // 유투브 임베드 일때 예외 처리
        if (window.self !== window.top)
        {
            log("유투브 임베드 확인")
            return location.hostname === 'www.youtube.com'
                && location.pathname.startsWith('/embed/');
        }

        log("일반 도메인 확인")
        return ALLOW_DOMAINS.some(domain => CURRENT_HOST.includes(domain));
    }

    /**
     * #### 허용 사이트 추가/제거 메뉴 생성
     * @returns {void} - 
     */
    function registerMenuCommands()
    {
        const IS_ALLOW = checkAllowDomain()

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
        log(`F KEY HANDLER: ${event.type}, ${event.key}, ${location.href}`);

        if (checkInputElement(event.target))
            return;

        if (event.key === 'f'
        || event.key === 'F'
        || event.keyCode === 70)
        {
            log("F KEY 차단 시도");

            event.preventDefault();
            event.stopPropagation();
            event.stopImmediatePropagation();

            if (event.type === 'keydown' && !isProcessing)
            {
                isProcessing = true;

                // 유투브 임베드일때, 부모 페이지에 전체화면 요청
                if (window.self !== window.top)
                {
                    const PARENT_ORIGIN = window.location.ancestorOrigins?.[0];

                    log(`[F KEY] 부모 Origin: ${PARENT_ORIGIN}`);

                    if (PARENT_ORIGIN)
                    {
                        window.parent.postMessage(
                            { type: 'GLOBAL_F_KEY' },
                            PARENT_ORIGIN
                        );

                        log("[F KEY] 부모 페이지로 메시지 전송 완료");
                    }
                    else
                        log("[F KEY] 부모 Origin 확인 실패");
                }
                else
                {
                    log("[F KEY] 부모 페이지에서 직접 감지");

                    toggleStandardFullscreen();
                }

                setTimeout(() =>
                {
                    isProcessing = false;
                    log("[F KEY] 처리 잠금 해제");
                }, 200);
            }
        }
    }

    /**
     * #### 전용 디버그 로거
     * @description [JKCFF] [타임스탬프] [호출함수명] \n 메시지 구성
     * @param {string} msg - 메시지
     * @returns {void} - 
     */
    function log(msg) 
    {
        if(IS_DEBUG === false)
            return
    
        const now = new Date();
        // `HH:MM:SS` 형식 추출
        const timeStr = now.toTimeString().split(' ')[0]; 
    
         // log()를 직접 호출한 함수명 추출
        const caller = new Error().stack
            ?.split('\n')[2]
            ?.trim()
            ?.match(/at (.+?) \(/)?.[1] ?? `unknown`;
    
        console.log(`[JKCFF] [${timeStr}] [${caller}]\n${msg}`);
    }

    // MARK: 실행 영역
    // 사이트 추가/제거 옵션 추가
    if (document.readyState === 'loading')
        document.addEventListener('DOMContentLoaded', registerMenuCommands);
    else
        registerMenuCommands();

    // 허용 사이트 체크
    if (!checkAllowDomain())
        return;

    beginPlay();
})();