/**
 * 카카오톡 이모티콘 생성기
 * Gemini API를 활용한 이모티콘 생성 앱
 */

// ===== Constants =====
const KAKAO_EMOTICON_SIZE = 360;
const STORAGE_KEY = 'gemini_api_key';

// 인기 있는 이모티콘 말풍선 텍스트 예시 (2024 트렌드)
const BUBBLE_TEXTS = {
    greeting: ['안녕!', '하이~', '반가워!', '헬로우~', '왔어!'],
    happy: ['좋아!', '최고야!', '행복해~', '신나!', '야호!', 'ㅋㅋㅋ', '헤헿'],
    sad: ['흑흑', '슬퍼...', '우울해', '에휴', '힘들어'],
    angry: ['화나!', '짜증나', '뭐야!', '으악!', '싫어!'],
    love: ['사랑해♥', '좋아해', '보고싶어', '뽀뽀', '쪽~'],
    tired: ['피곤해', '졸려...', '힘들다', '퇴근하고파', '월요병'],
    work: ['화이팅!', '열일중', '바빠바빠', '회의중', '칼퇴각'],
    food: ['배고파', '맛있겠다', '냠냠', '먹자!', '치킨각'],
    surprise: ['헐!', '대박!', '뭐?!', '진짜?!', '와우!'],
    agree: ['ㅇㅋ', '알겠어', '그래그래', '인정', 'ㄱㄱ'],
    refuse: ['안돼!', '싫어', 'ㄴㄴ', '패스', '거절!'],
    cute: ['뿌잉', '에헤헤', '냥~', '귀여워', '깜찍']
};

// ===== State =====
let state = {
    apiKey: '',
    uploadedImage: null,
    characterImage: null,
    emoticons: [],
    emoticonSounds: {}, // {emoticonId: audioDataUrl}
    isLoading: false,
    isGenerationStopped: false
};

// ===== DOM Elements =====
const elements = {
    // Header
    appLogo: document.getElementById('appLogo'),
    apiKeyInput: document.getElementById('apiKeyInput'),
    toggleApiKey: document.getElementById('toggleApiKey'),
    saveApiKey: document.getElementById('saveApiKey'),

    // Sidebar - Character Creator
    uploadArea: document.getElementById('uploadArea'),
    photoInput: document.getElementById('photoInput'),
    uploadPlaceholder: document.getElementById('uploadPlaceholder'),
    uploadPreview: document.getElementById('uploadPreview'),
    convertCharacter: document.getElementById('convertCharacter'),
    characterResult: document.getElementById('characterResult'),
    characterPlaceholder: document.getElementById('characterPlaceholder'),
    sidebarCharacterImage: document.getElementById('sidebarCharacterImage'),
    downloadSidebarCharacter: document.getElementById('downloadSidebarCharacter'),

    // Sidebar - Tabs
    tabAiConvert: document.getElementById('tabAiConvert'),
    tabUpload: document.getElementById('tabUpload'),
    panelAiConvert: document.getElementById('panelAiConvert'),
    panelUpload: document.getElementById('panelUpload'),

    // Upload Character (for direct character upload)
    characterUploadArea: document.getElementById('characterUploadArea'),
    characterImageInput: document.getElementById('characterImageInput'),
    characterUploadPlaceholder: document.getElementById('characterUploadPlaceholder'),
    characterUploadPreview: document.getElementById('characterUploadPreview'),
    removeCharacterImage: document.getElementById('removeCharacterImage'),


    emoticonCount: document.getElementById('emoticonCount'),
    emoticonConcept: document.getElementById('emoticonConcept'),
    customBubbleTexts: document.getElementById('customBubbleTexts'),
    generateEmoticons: document.getElementById('generateEmoticons'),

    // Main Frame
    initialState: document.getElementById('initialState'),
    loadingState: document.getElementById('loadingState'),
    loadingProgress: document.getElementById('loadingProgress'),
    characterSection: document.getElementById('characterSection'),
    characterImage: document.getElementById('characterImage'),
    downloadCharacter: document.getElementById('downloadCharacter'),
    emoticonsSection: document.getElementById('emoticonsSection'),
    emoticonsGrid: document.getElementById('emoticonsGrid'),
    downloadAll: document.getElementById('downloadAll'),

    // Toast
    toast: document.getElementById('toast')
};

// ===== Initialization =====
function init() {
    loadApiKey();
    setupEventListeners();
}

function loadApiKey() {
    const savedKey = localStorage.getItem(STORAGE_KEY);
    if (savedKey) {
        state.apiKey = savedKey;
        elements.apiKeyInput.value = savedKey;
    }
}

function setupEventListeners() {
    // Logo click - reset
    elements.appLogo.addEventListener('click', resetApp);

    // API Key
    elements.toggleApiKey.addEventListener('click', toggleApiKeyVisibility);
    elements.saveApiKey.addEventListener('click', saveApiKey);
    elements.apiKeyInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') saveApiKey();
    });

    // Upload
    elements.uploadArea.addEventListener('click', () => elements.photoInput.click());
    elements.photoInput.addEventListener('change', handleFileUpload);

    // Drag and drop
    elements.uploadArea.addEventListener('dragover', handleDragOver);
    elements.uploadArea.addEventListener('dragleave', handleDragLeave);
    elements.uploadArea.addEventListener('drop', handleDrop);

    // Character conversion
    elements.convertCharacter.addEventListener('click', convertToCharacter);

    // Emoticon generation
    elements.generateEmoticons.addEventListener('click', generateEmoticons);

    // Tab switching
    elements.tabAiConvert.addEventListener('click', () => switchTab('ai'));
    elements.tabUpload.addEventListener('click', () => switchTab('upload'));

    // Character image upload (for emoticon settings - direct upload)
    elements.characterUploadArea.addEventListener('click', () => elements.characterImageInput.click());
    elements.characterImageInput.addEventListener('change', handleCharacterImageUpload);
    elements.removeCharacterImage.addEventListener('click', (e) => {
        e.stopPropagation();
        removeUploadedCharacterImage();
    });

    // Downloads
    if (elements.downloadCharacter) {
        elements.downloadCharacter.addEventListener('click', downloadCharacter);
    }
    elements.downloadSidebarCharacter.addEventListener('click', downloadCharacter);
    elements.downloadAll.addEventListener('click', downloadAllEmoticons);

    // Proposal Guide Modal
    const showProposalBtn = document.getElementById('showProposalGuide');
    const proposalModal = document.getElementById('proposalModal');
    const closeProposalBtn = document.getElementById('closeProposalModal');
    const modalOverlay = proposalModal?.querySelector('.modal-overlay');

    if (showProposalBtn && proposalModal) {
        showProposalBtn.addEventListener('click', () => {
            proposalModal.classList.remove('hidden');
        });
    }

    if (closeProposalBtn && proposalModal) {
        closeProposalBtn.addEventListener('click', () => {
            proposalModal.classList.add('hidden');
        });
    }

    if (modalOverlay && proposalModal) {
        modalOverlay.addEventListener('click', () => {
            proposalModal.classList.add('hidden');
        });
    }

    // ESC key to close modal
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && proposalModal && !proposalModal.classList.contains('hidden')) {
            proposalModal.classList.add('hidden');
        }
    });

    // Generate Proposal Info button
    const generateProposalInfoBtn = document.getElementById('generateProposalInfo');
    if (generateProposalInfoBtn) {
        generateProposalInfoBtn.addEventListener('click', generateProposalInfo);
    }
}

// ===== Reset =====
function resetApp() {
    // Reset state
    state.uploadedImage = null;
    state.characterImage = null;
    state.emoticons = [];
    state.isLoading = false;

    // Reset Upload UI
    elements.uploadPreview.classList.remove('visible');
    elements.uploadPreview.src = '';
    elements.uploadPlaceholder.style.display = 'flex';
    elements.convertCharacter.disabled = true;
    elements.emoticonConcept.value = '';
    elements.customBubbleTexts.value = '';

    // Reset Sidebar Character UI
    elements.sidebarCharacterImage.classList.remove('visible');
    elements.sidebarCharacterImage.src = '';
    elements.characterPlaceholder.style.display = 'flex';
    elements.downloadSidebarCharacter.classList.add('hidden');

    // Show initial state in main frame
    elements.initialState.classList.remove('hidden');
    elements.loadingState.classList.add('hidden');
    if (elements.characterSection) {
        elements.characterSection.classList.add('hidden');
    }
    elements.emoticonsSection.classList.add('hidden');
    elements.emoticonsGrid.innerHTML = '';

    showToast('앱이 초기화되었습니다', 'success');
}

// ===== API Key Management =====
function toggleApiKeyVisibility() {
    const input = elements.apiKeyInput;
    if (input.type === 'password') {
        input.type = 'text';
        elements.toggleApiKey.textContent = '🙈';
    } else {
        input.type = 'password';
        elements.toggleApiKey.textContent = '👁️';
    }
}

function saveApiKey() {
    const key = elements.apiKeyInput.value.trim();
    if (!key) {
        showToast('API Key를 입력해주세요', 'error');
        return;
    }

    state.apiKey = key;
    localStorage.setItem(STORAGE_KEY, key);
    showToast('API Key가 저장되었습니다', 'success');
}

function checkApiKey() {
    if (!state.apiKey) {
        alert('Gemini API Key를 입력해주세요!\n\n헤더 우측의 입력란에 API Key를 입력하고 저장 버튼을 눌러주세요.');
        elements.apiKeyInput.focus();
        return false;
    }
    return true;
}

// ===== File Upload =====
function handleDragOver(e) {
    e.preventDefault();
    elements.uploadArea.classList.add('drag-over');
}

function handleDragLeave(e) {
    e.preventDefault();
    elements.uploadArea.classList.remove('drag-over');
}

function handleDrop(e) {
    e.preventDefault();
    elements.uploadArea.classList.remove('drag-over');

    const files = e.dataTransfer.files;
    if (files.length > 0) {
        handleFile(files[0]);
    }
}

function handleFileUpload(e) {
    const file = e.target.files[0];
    if (file) {
        handleFile(file);
    }
}

// ===== Tab Switching =====
function switchTab(method) {
    if (method === 'ai') {
        elements.tabAiConvert.classList.add('active');
        elements.tabUpload.classList.remove('active');
        elements.panelAiConvert.classList.add('active');
        elements.panelUpload.classList.remove('active');
    } else {
        elements.tabAiConvert.classList.remove('active');
        elements.tabUpload.classList.add('active');
        elements.panelAiConvert.classList.remove('active');
        elements.panelUpload.classList.add('active');
    }
}


// 캐릭터 이미지 직접 업로드 (이모티콘 설정용)
function handleCharacterImageUpload(e) {
    const file = e.target.files[0];
    if (file && file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (event) => {
            state.characterImage = event.target.result;
            elements.characterUploadPreview.src = event.target.result;
            elements.characterUploadPreview.classList.add('visible');
            elements.characterUploadPlaceholder.style.display = 'none';
            elements.removeCharacterImage.classList.remove('hidden');
            showToast('캐릭터 이미지가 업로드되었습니다', 'success');
        };
        reader.readAsDataURL(file);
    }
}

function removeUploadedCharacterImage() {
    state.characterImage = null;
    elements.characterUploadPreview.src = '';
    elements.characterUploadPreview.classList.remove('visible');
    elements.characterUploadPlaceholder.style.display = 'flex';
    elements.removeCharacterImage.classList.add('hidden');
    elements.characterImageInput.value = '';
    showToast('캐릭터 이미지가 제거되었습니다', 'success');
}

function handleFile(file) {
    if (!file.type.startsWith('image/')) {
        showToast('이미지 파일만 업로드 가능합니다', 'error');
        return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
        state.uploadedImage = e.target.result;
        elements.uploadPreview.src = e.target.result;
        elements.uploadPreview.classList.add('visible');
        elements.uploadPlaceholder.style.display = 'none';
        elements.convertCharacter.disabled = false;
        showToast('이미지가 업로드되었습니다', 'success');
    };
    reader.readAsDataURL(file);
}

// ===== Character Conversion =====
async function convertToCharacter() {
    if (!checkApiKey()) return;
    if (!state.uploadedImage) {
        showToast('먼저 이미지를 업로드해주세요', 'error');
        return;
    }

    showLoading(true, '캐릭터 변환 중...');

    try {
        // 사진 속 주체를 자동 인식하여 적절한 캐릭터로 변환
        const prompt = `Chibi Character, Cute Character Illustration, 카카오 이모티콘 스타일

=== 한국적 귀여움 판단 기준 (Korean Cuteness Criteria) ===
당신은 최고의 한국 이모티콘 캐릭터 디자이너입니다. 다음 기준으로 귀여움을 평가하세요:

【필수 귀여움 요소】 (각 항목 충족 필수)
1. 머리:몸 비율 = 1:1 또는 2:1 (머리가 더 커야 함)
2. 눈은 얼굴의 40% 이상 차지, 반짝이는 하이라이트 필수
3. 볼터치 - 연분홍 볼 (수줍음/귀여움 표현)
4. 입은 작고 단순하게 (점 또는 작은 미소)
5. 손발은 아기처럼 통통하고 작게
6. 전체적으로 동글동글한 실루엣

【한국 감성 특별 요소】
- 말랑말랑해 보이는 질감
- 부드러운 파스텔 톤 (단, 원본 색상 유지!)
- 보호본능을 자극하는 순수한 표정
- 카카오톡/라인프렌즈 스타일의 친근함

=== 색상 보존 규칙 (절대 준수) ===
⚠️ 흰색 털 = 순백색 (#FFFFFF) - 크림색/베이지색/노란색 절대 금지!
⚠️ 원본 사진의 털 색상을 100% 동일하게 유지
⚠️ 옷 색상(빨간 패딩 등)도 정확히 보존

=== 스타일 요구사항 ===
- 깔끔한 두꺼운 외곽선
- 순백색 배경
- 전신이 보이도록
- 고급스러운 일러스트 품질

=== 자가 평가 체크리스트 ===
생성 전 다음을 확인하세요:
□ 머리가 몸보다 크거나 같은가? → 귀여움 ✓
□ 눈이 크고 반짝이는가? → 귀여움 ✓
□ 볼이 발그레한가? → 귀여움 ✓
□ 전체적으로 동글동글한가? → 귀여움 ✓
□ 원본 색상(털, 옷)이 보존되었는가? → 필수 ✓
□ 한국인이 보면 "어머 귀여워!"라고 할 것 같은가? → 최종 확인 ✓

모든 항목을 충족하는 최적의 결과만 제시하세요.

EXAMPLE: 흰색 포메라니안 + 빨간 패딩 → 순백색 동글동글 치비 강아지 + 빨간 패딩 + 볼터치 + 반짝이는 큰 눈`;

        const result = await callGeminiImageAPI(prompt, state.uploadedImage);

        if (result && result.image) {
            state.characterImage = result.image;

            // 사이드바에 캐릭터 표시
            elements.sidebarCharacterImage.src = result.image;
            elements.sidebarCharacterImage.classList.add('visible');
            elements.characterPlaceholder.style.display = 'none';
            elements.downloadSidebarCharacter.classList.remove('hidden');

            // 우측 프레임의 캐릭터 섹션도 업데이트 (옵션)
            if (elements.characterImage) {
                elements.characterImage.src = result.image;
            }

            showToast('캐릭터가 생성되었습니다!', 'success');
        } else {
            throw new Error('이미지 생성 실패');
        }
    } catch (error) {
        console.error('Character conversion error:', error);
        showToast('캐릭터 변환 중 오류가 발생했습니다: ' + error.message, 'error');
    } finally {
        showLoading(false);
    }
}

// ===== Emoticon Generation =====
async function generateEmoticons() {
    if (!checkApiKey()) return;

    const count = parseInt(elements.emoticonCount.value);
    const concept = elements.emoticonConcept.value.trim();

    if (!concept) {
        showToast('이모티콘 컨셉을 입력해주세요', 'error');
        elements.emoticonConcept.focus();
        return;
    }

    // 중지 버튼으로 전환
    state.isGenerationStopped = false;
    elements.generateEmoticons.textContent = '⏹️ 중지';
    elements.generateEmoticons.classList.add('btn-stop');
    elements.generateEmoticons.onclick = stopGeneration;

    showLoading(true, '이모티콘 생성 중...');
    state.emoticons = [];
    elements.emoticonsGrid.innerHTML = '';

    // 이모티콘 섹션 표시
    elements.emoticonsSection.classList.remove('hidden');
    elements.initialState.classList.add('hidden');

    // 미리 빈 칸 생성
    for (let i = 0; i < count; i++) {
        createEmptySlot(i + 1);
    }

    try {
        // 사용자 입력 말풍선 문구 확인
        const customTextsInput = elements.customBubbleTexts.value.trim();
        let bubbleTexts;

        if (customTextsInput) {
            // 사용자가 직접 입력한 문구 사용 (쉼표로 구분)
            const userTexts = customTextsInput.split(',').map(text => text.trim()).filter(text => text.length > 0);

            if (userTexts.length >= count) {
                // 사용자 입력이 충분하면 그대로 사용
                bubbleTexts = userTexts.slice(0, count);
            } else {
                // 입력된 문구가 부족하면 나머지는 AI가 자동 생성
                const remainingCount = count - userTexts.length;
                const aiTexts = await generateBubbleTexts(concept, remainingCount, userTexts);
                bubbleTexts = [...userTexts, ...aiTexts];
            }
        } else {
            // 컨셉에 맞는 말풍선 텍스트 AI 전체 자동 생성
            bubbleTexts = await generateBubbleTexts(concept, count, []);
        }

        for (let i = 0; i < count; i++) {
            // 중지 체크
            if (state.isGenerationStopped) {
                showToast(`생성이 중지되었습니다. ${state.emoticons.length}개 완료`, 'success');
                break;
            }

            elements.loadingProgress.textContent = `${i + 1} / ${count}`;

            const bubbleText = bubbleTexts[i] || getRandomBubbleText();
            const emotion = getEmotionFromBubble(bubbleText);

            // 참고 이미지 스타일 기반 프롬프트 - 캐릭터 일관성 + 표정/동작 강화
            const prompt = `Create emoticon #${i + 1} for this character expressing: "${bubbleText}"

${state.characterImage ? `CRITICAL - CHARACTER CONSISTENCY:
- You MUST maintain EXACT same character appearance from the reference image
- Same face shape, hairstyle, hair color, glasses (if any)
- Same outfit colors and style
- Same art style and proportions
- Only change the EXPRESSION and POSE to match "${bubbleText}"` : 'Create a cute chibi character'}

EXPRESSION & POSE for "${bubbleText}":
- Facial expression must clearly show "${bubbleText}" emotion
- Use appropriate hand gestures (thumbs up, waving, clapping, etc.)
- Body pose should match the emotion (jumping, slouching, dancing, etc.)
- Eyes and mouth should express the feeling

STYLE REQUIREMENTS:
- 2-head tall chibi proportions (big head, tiny body)
- Soft pastel colors, thick black outlines
- Light pink cheeks
- White background
- Include speech bubble with "${bubbleText}" in Korean
- Kakao emoticon quality

OUTPUT: An emoticon showing "${bubbleText}" emotion with appropriate expression and pose.`;

            try {
                // 재시도 로직 포함 - 최대 3회 시도
                let result = null;
                let attempts = 0;
                const maxAttempts = 3;

                while (attempts < maxAttempts && !result) {
                    attempts++;
                    try {
                        // 재시도 시 추가 대기
                        if (attempts > 1) {
                            const retryDelay = attempts * 3000; // 3초, 6초 대기
                            elements.loadingProgress.textContent = `${i + 1} / ${count} (재시도 ${attempts}/${maxAttempts})`;
                            await delay(retryDelay);
                        }

                        result = await callGeminiImageAPI(
                            prompt,
                            state.characterImage || null
                        );
                    } catch (apiError) {
                        console.log(`Emoticon ${i + 1} attempt ${attempts} failed:`, apiError.message);

                        // 속도 제한 에러는 재시도, 다른 에러는 바로 실패
                        if (!apiError.message.includes('속도 제한') && attempts >= maxAttempts) {
                            throw apiError;
                        }
                    }
                }

                if (result && result.image) {
                    const emoticon = {
                        id: i + 1,
                        image: result.image,
                        bubble: bubbleText,
                        emotion: emotion
                    };
                    state.emoticons.push(emoticon);
                    updateSlotWithEmoticon(emoticon);
                } else {
                    // 모든 재시도 실패시 슬롯에 에러 표시
                    markSlotAsError(i + 1, bubbleText);
                }
            } catch (error) {
                console.error(`Emoticon ${i + 1} generation error:`, error);
                markSlotAsError(i + 1, bubbleText);
            }

            // Rate limiting - API 호출 간격 (3초로 증가)
            if (i < count - 1 && !state.isGenerationStopped) {
                elements.loadingProgress.textContent = `${i + 1} / ${count} 완료, 다음 생성 대기중...`;
                await delay(3000);
            }
        }

        elements.emoticonsSection.classList.remove('hidden');
        elements.initialState.classList.add('hidden');
        showToast(`${state.emoticons.length}개의 이모티콘이 생성되었습니다!`, 'success');

    } catch (error) {
        console.error('Emoticon generation error:', error);
        showToast('이모티콘 생성 중 오류가 발생했습니다: ' + error.message, 'error');
    } finally {
        showLoading(false);
        // 생성 버튼 복원
        resetGenerateButton();
    }
}

function stopGeneration() {
    state.isGenerationStopped = true;
    showToast('생성 중지 요청...', 'success');
}

function resetGenerateButton() {
    elements.generateEmoticons.textContent = '🚀 이모티콘 생성';
    elements.generateEmoticons.classList.remove('btn-stop');
    elements.generateEmoticons.onclick = generateEmoticons;
}

async function generateBubbleTexts(concept, count, existingTexts = []) {
    try {
        const existingNote = existingTexts.length > 0
            ? `\n이미 사용된 문구: ${existingTexts.join(', ')} - 이와 중복되지 않게 생성해주세요.`
            : '';

        const prompt = `카카오톡 이모티콘 컨셉: "${concept}"${existingNote}

이 컨셉에 맞는 이모티콘 말풍선 텍스트 ${count}개를 생성해주세요.
- 한국어로 작성
- 최대 10글자 이내
- MZ세대 언어 스타일
- 일상에서 자주 쓰는 표현
- 각각 다른 감정/상황 표현

JSON 배열 형식으로만 응답해주세요. 예: ["안녕!", "좋아!", "헐..."]`;

        const response = await callGeminiTextAPI(prompt);

        // JSON 파싱 시도
        const jsonMatch = response.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
            return JSON.parse(jsonMatch[0]);
        }

        // 파싱 실패시 기본 텍스트 반환
        return generateDefaultBubbleTexts(count);

    } catch (error) {
        console.error('Bubble text generation error:', error);
        return generateDefaultBubbleTexts(count);
    }
}

function generateDefaultBubbleTexts(count) {
    const allTexts = Object.values(BUBBLE_TEXTS).flat();
    const shuffled = allTexts.sort(() => Math.random() - 0.5);
    return shuffled.slice(0, count);
}

function getRandomBubbleText() {
    const allTexts = Object.values(BUBBLE_TEXTS).flat();
    return allTexts[Math.floor(Math.random() * allTexts.length)];
}

function getEmotionFromBubble(text) {
    for (const [emotion, texts] of Object.entries(BUBBLE_TEXTS)) {
        if (texts.includes(text)) {
            return emotion;
        }
    }
    return 'happy';
}

function createPlaceholderEmoticon(id, bubble) {
    // SVG 플레이스홀더 이미지 생성
    const svg = `
        <svg xmlns="http://www.w3.org/2000/svg" width="360" height="360" viewBox="0 0 360 360">
            <rect fill="#f0f0f0" width="360" height="360"/>
            <circle cx="180" cy="160" r="80" fill="#ffd93d"/>
            <circle cx="150" cy="140" r="12" fill="#333"/>
            <circle cx="210" cy="140" r="12" fill="#333"/>
            <path d="M140 190 Q180 220 220 190" stroke="#333" stroke-width="4" fill="none"/>
            <rect x="80" y="260" rx="16" ry="16" width="200" height="40" fill="white" stroke="#ddd"/>
            <text x="180" y="288" font-size="16" text-anchor="middle" fill="#333" font-family="sans-serif">${bubble}</text>
        </svg>
    `;
    const dataUrl = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg)));

    return {
        id: id,
        image: dataUrl,
        bubble: bubble,
        emotion: 'happy',
        isPlaceholder: true
    };
}

// 빈 슬롯 생성
function createEmptySlot(slotNumber) {
    const card = document.createElement('div');
    card.className = 'emoticon-card empty-slot';
    card.id = `emoticon-slot-${slotNumber}`;
    card.innerHTML = `
        <div class="emoticon-image-wrapper">
            <div class="slot-placeholder">
                <div class="slot-spinner"></div>
                <span class="slot-number">${slotNumber}</span>
            </div>
        </div>
        <div class="emoticon-bubble">생성 대기중...</div>
        <div class="emoticon-actions">
            <button class="btn-emoticon-download" disabled>
                📥 PNG
            </button>
            <button class="btn-emoticon-gif" disabled>
                🎬 GIF
            </button>
        </div>
    `;
    elements.emoticonsGrid.appendChild(card);
}

// 슬롯에 이모티콘 업데이트
function updateSlotWithEmoticon(emoticon) {
    const slot = document.getElementById(`emoticon-slot-${emoticon.id}`);
    if (slot) {
        slot.classList.remove('empty-slot');
        slot.classList.add('filled-slot');

        const hasSound = state.emoticonSounds[emoticon.id];

        slot.innerHTML = `
            <div class="emoticon-image-wrapper emoticon-clickable" data-id="${emoticon.id}">
                <img src="${emoticon.image}" alt="이모티콘 ${emoticon.id}" class="emoticon-image">
                <div class="sound-indicator ${hasSound ? 'has-sound' : ''}">
                    <span>🔊</span>
                </div>
            </div>
            <div class="emoticon-bubble">${emoticon.bubble}</div>
            <div class="emoticon-actions">
                <button class="btn-emoticon-download" data-id="${emoticon.id}">
                    📥 PNG
                </button>
                <button class="btn-emoticon-gif" data-id="${emoticon.id}">
                    🎬 GIF
                </button>
            </div>
            <div class="emoticon-sound-actions">
                <button class="btn-emoticon-sound" data-id="${emoticon.id}" title="소리 재생">
                    🔊 재생
                </button>
                <button class="btn-emoticon-add-voice" data-id="${emoticon.id}" data-bubble="${emoticon.bubble}" title="AI 음성 생성">
                    🎤 소리추가
                </button>
            </div>
        `;

        // 개별 다운로드 이벤트
        slot.querySelector('.btn-emoticon-download').addEventListener('click', () => {
            downloadEmoticon(emoticon);
        });

        // GIF 변환 이벤트
        slot.querySelector('.btn-emoticon-gif').addEventListener('click', (e) => {
            convertToGif(emoticon, e.target);
        });

        // 이모티콘 클릭시 소리 재생
        slot.querySelector('.emoticon-clickable').addEventListener('click', () => {
            playEmoticonSound(emoticon.id);
        });

        // 소리 재생 버튼
        slot.querySelector('.btn-emoticon-sound').addEventListener('click', () => {
            playEmoticonSound(emoticon.id);
        });

        // AI 음성 추가 버튼
        slot.querySelector('.btn-emoticon-add-voice').addEventListener('click', (e) => {
            const bubble = e.target.dataset.bubble;
            generateVoiceForEmoticon(emoticon.id, bubble, e.target);
        });
    }
}

// 슬롯에 에러 표시
function markSlotAsError(slotNumber, bubbleText) {
    const slot = document.getElementById(`emoticon-slot-${slotNumber}`);
    if (slot) {
        slot.classList.remove('empty-slot');
        slot.classList.add('error-slot');
        slot.innerHTML = `
            <div class="emoticon-image-wrapper">
                <div class="slot-error">
                    <span>❌</span>
                </div>
            </div>
            <div class="emoticon-bubble">${bubbleText}</div>
            <div class="emoticon-actions">
                <button class="btn-emoticon-regenerate" data-id="${slotNumber}" data-bubble="${bubbleText}">
                    🔄 재생성
                </button>
            </div>
        `;

        // 재생성 버튼 이벤트 연결
        slot.querySelector('.btn-emoticon-regenerate').addEventListener('click', (e) => {
            const id = parseInt(e.target.dataset.id);
            const bubble = e.target.dataset.bubble;
            regenerateEmoticon(id, bubble);
        });
    }
}
function renderEmoticonCard(emoticon) {
    const card = document.createElement('div');
    card.className = 'emoticon-card';
    card.innerHTML = `
        <div class="emoticon-image-wrapper">
            <img src="${emoticon.image}" alt="이모티콘 ${emoticon.id}" class="emoticon-image">
        </div>
        <div class="emoticon-bubble">${emoticon.bubble}</div>
        <div class="emoticon-actions">
            <button class="btn-emoticon-download" data-id="${emoticon.id}">
                📥 PNG
            </button>
            <button class="btn-emoticon-gif" data-id="${emoticon.id}">
                🎬 GIF
            </button>
        </div>
    `;

    // 개별 다운로드 이벤트
    card.querySelector('.btn-emoticon-download').addEventListener('click', () => {
        downloadEmoticon(emoticon);
    });

    // GIF 변환 이벤트
    card.querySelector('.btn-emoticon-gif').addEventListener('click', (e) => {
        convertToGif(emoticon, e.target);
    });

    elements.emoticonsGrid.appendChild(card);
}

// ===== 개별 이모티콘 재생성 =====
async function regenerateEmoticon(slotNumber, bubbleText) {
    if (!checkApiKey()) return;

    const slot = document.getElementById(`emoticon-slot-${slotNumber}`);
    if (!slot) return;

    // 로딩 상태로 변경
    slot.classList.remove('error-slot');
    slot.classList.add('empty-slot');
    slot.innerHTML = `
        <div class="emoticon-image-wrapper">
            <div class="slot-placeholder">
                <div class="slot-spinner"></div>
                <span class="slot-number">${slotNumber}</span>
            </div>
        </div>
        <div class="emoticon-bubble">재생성 중...</div>
        <div class="emoticon-actions">
            <button class="btn-emoticon-download" disabled>
                📥 PNG
            </button>
            <button class="btn-emoticon-gif" disabled>
                🎬 GIF
            </button>
        </div>
    `;

    try {
        const emotion = getEmotionFromBubble(bubbleText);

        // 이모티콘 생성 프롬프트
        const prompt = `Create emoticon #${slotNumber} for this character expressing: "${bubbleText}"

${state.characterImage ? `CRITICAL - CHARACTER CONSISTENCY:
- You MUST maintain EXACT same character appearance from the reference image
- Same face shape, hairstyle, hair color, glasses (if any)
- Same outfit colors and style
- Same art style and proportions
- Only change the EXPRESSION and POSE to match "${bubbleText}"` : 'Create a cute chibi character'}

EXPRESSION & POSE for "${bubbleText}":
- Facial expression must clearly show "${bubbleText}" emotion
- Use appropriate hand gestures (thumbs up, waving, clapping, etc.)
- Body pose should match the emotion (jumping, slouching, dancing, etc.)
- Eyes and mouth should express the feeling

STYLE REQUIREMENTS:
- 2-head tall chibi proportions (big head, tiny body)
- Soft pastel colors, thick black outlines
- Light pink cheeks
- White background
- Include speech bubble with "${bubbleText}" in Korean
- Kakao emoticon quality

OUTPUT: An emoticon showing "${bubbleText}" emotion with appropriate expression and pose.`;

        const result = await callGeminiImageAPIWithRetry(
            prompt,
            state.characterImage || null
        );

        if (result && result.image) {
            const emoticon = {
                id: slotNumber,
                image: result.image,
                bubble: bubbleText,
                emotion: emotion
            };

            // 기존 이모티콘 배열에서 해당 ID를 찾아 업데이트하거나 추가
            const existingIndex = state.emoticons.findIndex(e => e.id === slotNumber);
            if (existingIndex >= 0) {
                state.emoticons[existingIndex] = emoticon;
            } else {
                state.emoticons.push(emoticon);
            }

            updateSlotWithEmoticon(emoticon);
            showToast(`이모티콘 #${slotNumber} 재생성 완료!`, 'success');
        } else {
            throw new Error('이미지 생성 실패');
        }
    } catch (error) {
        console.error(`Emoticon ${slotNumber} regeneration error:`, error);
        markSlotAsError(slotNumber, bubbleText);
        showToast(`이모티콘 #${slotNumber} 재생성 실패: ${error.message}`, 'error');
    }
}

// ===== Gemini API Calls =====
async function callGeminiImageAPI(prompt, referenceImage = null) {
    // Gemini 2.0 Flash 이미지 생성 모델 사용
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp-image-generation:generateContent?key=${state.apiKey}`;

    const parts = [];

    // 참조 이미지가 있으면 추가 (이미지를 먼저 넣음)
    if (referenceImage) {
        const base64Data = referenceImage.split(',')[1];
        const mimeType = referenceImage.split(';')[0].split(':')[1] || 'image/png';

        // 이미지 먼저
        parts.push({
            inlineData: {
                mimeType: mimeType,
                data: base64Data
            }
        });

        // 이미지 참조 프롬프트 + 원본 프롬프트
        parts.push({
            text: `Look at this image carefully. This is a photo of a HUMAN PERSON. ${prompt}`
        });
    } else {
        parts.push({ text: prompt });
    }

    const requestBody = {
        contents: [{
            role: 'user',
            parts: parts
        }],
        generationConfig: {
            responseModalities: ['TEXT', 'IMAGE']
        }
    };

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
        const errorData = await response.json();
        console.error('API Error:', errorData);

        // 속도 제한 에러 처리
        if (response.status === 429) {
            throw new Error('API 속도 제한 초과! 잠시 후 다시 시도해주세요.');
        }

        throw new Error(errorData.error?.message || 'API 요청 실패');
    }

    const data = await response.json();
    console.log('API Response:', data);

    // 이미지 데이터 추출
    if (data.candidates && data.candidates[0]?.content?.parts) {
        for (const part of data.candidates[0].content.parts) {
            if (part.inlineData) {
                return {
                    image: `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`
                };
            }
        }
    }

    throw new Error('이미지 생성에 실패했습니다. 다시 시도해주세요.');
}

// 재시도 로직이 포함된 API 호출
async function callGeminiImageAPIWithRetry(prompt, referenceImage = null, maxRetries = 2) {
    let lastError;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
            if (attempt > 0) {
                // 재시도 전 대기 (지수 백오프)
                const waitTime = Math.pow(2, attempt) * 2000; // 2초, 4초, 8초...
                showToast(`API 재시도 중... (${attempt}/${maxRetries})`, 'success');
                await delay(waitTime);
            }

            return await callGeminiImageAPI(prompt, referenceImage);
        } catch (error) {
            lastError = error;

            // 속도 제한이 아닌 다른 에러는 바로 throw
            if (!error.message.includes('속도 제한')) {
                throw error;
            }

            console.log(`Attempt ${attempt + 1} failed:`, error.message);
        }
    }

    throw lastError;
}

async function callGeminiTextAPI(prompt) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${state.apiKey}`;

    const requestBody = {
        contents: [{
            role: 'user',
            parts: [{ text: prompt }]
        }]
    };

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || 'API 요청 실패');
    }

    const data = await response.json();

    if (data.candidates && data.candidates[0]?.content?.parts?.[0]?.text) {
        return data.candidates[0].content.parts[0].text;
    }

    throw new Error('텍스트 응답을 찾을 수 없습니다');
}

// ===== Sound Functions =====
// AI 음성 생성 함수
async function generateVoiceForEmoticon(emoticonId, bubbleText, button) {
    if (!('speechSynthesis' in window)) {
        showToast('이 브라우저는 음성 합성을 지원하지 않습니다', 'error');
        return;
    }

    const originalText = button.textContent;
    button.textContent = '생성중...';
    button.disabled = true;

    try {
        // 이모티콘 컨셉 가져오기
        const concept = elements.emoticonConcept.value.trim() || '귀여운';

        // 감정별 음성 설정 결정
        const voiceSettings = getVoiceSettingsForEmotion(bubbleText, concept);

        // Web Speech API로 음성 생성 및 녹음
        const audioBlob = await synthesizeSpeech(bubbleText, voiceSettings);

        if (audioBlob) {
            // Blob을 Data URL로 변환
            const reader = new FileReader();
            reader.onloadend = () => {
                state.emoticonSounds[emoticonId] = reader.result;

                // 사운드 인디케이터 업데이트
                const slot = document.getElementById(`emoticon-slot-${emoticonId}`);
                if (slot) {
                    const indicator = slot.querySelector('.sound-indicator');
                    if (indicator) {
                        indicator.classList.add('has-sound');
                    }
                }

                showToast(`"${bubbleText}" 음성이 추가되었습니다!`, 'success');

                // 바로 재생
                playEmoticonSound(emoticonId);
            };
            reader.readAsDataURL(audioBlob);
        }
    } catch (error) {
        console.error('Voice generation error:', error);
        showToast('음성 생성 중 오류가 발생했습니다', 'error');
    } finally {
        button.textContent = originalText;
        button.disabled = false;
    }
}

// 감정에 맞는 음성 설정 반환
function getVoiceSettingsForEmotion(bubbleText, concept) {
    const text = bubbleText.toLowerCase();

    // 기본 설정
    let settings = {
        rate: 1.0,      // 속도 (0.1 ~ 10)
        pitch: 1.0,     // 음높이 (0 ~ 2)
        volume: 1.0,    // 볼륨 (0 ~ 1)
        voiceType: 'female' // 'female', 'male', 'child'
    };

    // 귀여운/아이 컨셉
    if (/귀여|아이|아기|유아|뿌잉|냥|깜찍|애교/.test(text) || /귀여|아이|아기/.test(concept)) {
        settings.pitch = 1.5;
        settings.rate = 1.1;
        settings.voiceType = 'child';
    }
    // 신남/행복
    else if (/좋[아]|최고|행복|신[나]|야호|ㅋㅋ|화이팅|파이팅/.test(text)) {
        settings.pitch = 1.3;
        settings.rate = 1.2;
    }
    // 슬픔
    else if (/흑|슬[퍼픔]|우울|에휴|힘들|ㅠㅠ/.test(text)) {
        settings.pitch = 0.8;
        settings.rate = 0.8;
    }
    // 화남
    else if (/화[나]|짜증|뭐야|으악|싫/.test(text)) {
        settings.pitch = 0.9;
        settings.rate = 1.3;
    }
    // 사랑/애정
    else if (/사랑|좋아[해]|보고[싶]|뽀뽀/.test(text)) {
        settings.pitch = 1.2;
        settings.rate = 0.9;
    }
    // 피곤/졸림
    else if (/피곤|졸[려림]|힘들|퇴근/.test(text)) {
        settings.pitch = 0.85;
        settings.rate = 0.7;
    }
    // 놀람
    else if (/헐|대박|뭐[?!]|진짜|와우|깜짝/.test(text)) {
        settings.pitch = 1.4;
        settings.rate = 1.4;
    }
    // 인사
    else if (/안녕|하이|반가|헬로|바이|잘가/.test(text)) {
        settings.pitch = 1.2;
        settings.rate = 1.0;
    }

    return settings;
}

// Web Speech API로 음성 합성 (MediaRecorder로 녹음)
function synthesizeSpeech(text, settings) {
    return new Promise((resolve, reject) => {
        try {
            const synth = window.speechSynthesis;
            const utterance = new SpeechSynthesisUtterance(text);

            // 한국어 음성 찾기
            let voices = synth.getVoices();

            // 음성이 아직 로드되지 않았다면 대기
            if (voices.length === 0) {
                synth.onvoiceschanged = () => {
                    voices = synth.getVoices();
                    setVoiceAndSpeak(utterance, voices, settings, text, resolve, reject);
                };
            } else {
                setVoiceAndSpeak(utterance, voices, settings, text, resolve, reject);
            }
        } catch (error) {
            reject(error);
        }
    });
}

function setVoiceAndSpeak(utterance, voices, settings, text, resolve, reject) {
    // 한국어 음성 필터링
    const koreanVoices = voices.filter(v => v.lang.includes('ko'));

    // 성별에 맞는 음성 선택
    let selectedVoice = koreanVoices[0];

    if (settings.voiceType === 'female' || settings.voiceType === 'child') {
        // 여성/아이 목소리 선호
        const femaleVoice = koreanVoices.find(v =>
            v.name.toLowerCase().includes('female') ||
            v.name.includes('여') ||
            v.name.includes('Yuna') ||
            v.name.includes('Heami')
        );
        if (femaleVoice) selectedVoice = femaleVoice;
    } else if (settings.voiceType === 'male') {
        const maleVoice = koreanVoices.find(v =>
            v.name.toLowerCase().includes('male') ||
            v.name.includes('남')
        );
        if (maleVoice) selectedVoice = maleVoice;
    }

    if (selectedVoice) {
        utterance.voice = selectedVoice;
    }

    utterance.lang = 'ko-KR';
    utterance.rate = settings.rate;
    utterance.pitch = settings.pitch;
    utterance.volume = settings.volume;

    // AudioContext를 사용하여 음성 캡처
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const dest = audioContext.createMediaStreamDestination();

    // MediaRecorder 설정
    const mediaRecorder = new MediaRecorder(dest.stream, { mimeType: 'audio/webm' });
    const audioChunks = [];

    mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunks.push(e.data);
    };

    mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
        resolve(audioBlob);
    };

    // 음성 출력을 직접 사용 (Web Speech API는 AudioContext로 직접 캡처가 어려움)
    // 대신 음성 합성 완료 후 효과음 생성
    utterance.onend = () => {
        // Web Speech API는 직접 녹음이 어려워서
        // 대신 오디오 생성으로 대체
        generateSpeechAudio(text, settings).then(resolve).catch(reject);
    };

    utterance.onerror = (err) => {
        // 오류 시에도 대체 오디오 생성
        generateSpeechAudio(text, settings).then(resolve).catch(reject);
    };

    // 음성 재생 (사용자에게 들리도록)
    window.speechSynthesis.speak(utterance);
}

// 텍스트 기반 오디오 생성 (멜로디 + 비프)
async function generateSpeechAudio(text, settings) {
    return new Promise((resolve) => {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const sampleRate = audioContext.sampleRate;

        // 텍스트 길이에 따른 오디오 길이 (글자당 약 0.15초)
        const duration = Math.max(0.5, Math.min(2.0, text.length * 0.12));
        const numSamples = Math.floor(sampleRate * duration);

        // 오디오 버퍼 생성
        const audioBuffer = audioContext.createBuffer(1, numSamples, sampleRate);
        const channelData = audioBuffer.getChannelData(0);

        // 기본 주파수 (음높이에 따라 조정)
        const baseFreq = 300 * settings.pitch;

        // 음성처럼 들리는 톤 생성 (여러 하모닉스 조합)
        for (let i = 0; i < numSamples; i++) {
            const t = i / sampleRate;
            const progress = i / numSamples;

            // 엔벨로프 (시작과 끝 부드럽게)
            const envelope = Math.sin(progress * Math.PI);

            // 기본 사인파 + 하모닉스
            let sample = 0;
            sample += Math.sin(2 * Math.PI * baseFreq * t) * 0.5;
            sample += Math.sin(2 * Math.PI * baseFreq * 2 * t) * 0.25;
            sample += Math.sin(2 * Math.PI * baseFreq * 3 * t) * 0.15;

            // 비브라토 효과
            const vibrato = Math.sin(2 * Math.PI * 5 * t) * 0.02;
            sample *= (1 + vibrato);

            // 글자 수에 따른 리듬 변화
            const syllableFreq = text.length / duration;
            const syllableEnvelope = 0.7 + 0.3 * Math.sin(2 * Math.PI * syllableFreq * t);
            sample *= syllableEnvelope;

            // 엔벨로프 적용
            sample *= envelope * 0.4;

            channelData[i] = sample;
        }

        // AudioBuffer를 WAV Blob으로 변환
        const wavBlob = audioBufferToWav(audioBuffer);
        resolve(wavBlob);
    });
}

// AudioBuffer를 WAV Blob으로 변환
function audioBufferToWav(audioBuffer) {
    const numChannels = audioBuffer.numberOfChannels;
    const sampleRate = audioBuffer.sampleRate;
    const format = 1; // PCM
    const bitDepth = 16;

    const bytesPerSample = bitDepth / 8;
    const blockAlign = numChannels * bytesPerSample;

    const data = audioBuffer.getChannelData(0);
    const samples = data.length;
    const buffer = new ArrayBuffer(44 + samples * bytesPerSample);
    const view = new DataView(buffer);

    // WAV 헤더 작성
    const writeString = (offset, string) => {
        for (let i = 0; i < string.length; i++) {
            view.setUint8(offset + i, string.charCodeAt(i));
        }
    };

    writeString(0, 'RIFF');
    view.setUint32(4, 36 + samples * bytesPerSample, true);
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, format, true);
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * blockAlign, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitDepth, true);
    writeString(36, 'data');
    view.setUint32(40, samples * bytesPerSample, true);

    // 오디오 데이터 작성
    let offset = 44;
    for (let i = 0; i < samples; i++) {
        const sample = Math.max(-1, Math.min(1, data[i]));
        view.setInt16(offset, sample * 0x7FFF, true);
        offset += 2;
    }

    return new Blob([buffer], { type: 'audio/wav' });
}

// 이모티콘 소리 재생
function playEmoticonSound(emoticonId) {
    const customSound = state.emoticonSounds[emoticonId];

    if (customSound) {
        // 사용자 업로드 소리 재생
        const audio = new Audio(customSound);
        audio.volume = 0.7;
        audio.play().catch(err => console.log('Audio play failed:', err));
    } else {
        // 기본 효과음 재생 (Web Audio API)
        playDefaultSound(emoticonId);
    }

    // 시각적 피드백
    const slot = document.getElementById(`emoticon-slot-${emoticonId}`);
    if (slot) {
        const img = slot.querySelector('.emoticon-image');
        if (img) {
            img.classList.add('sound-playing');
            setTimeout(() => img.classList.remove('sound-playing'), 300);
        }
    }
}

// 기본 효과음 생성 (Web Audio API)
function playDefaultSound(emoticonId) {
    try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();

        // 이모티콘 ID에 따라 다른 효과음 생성
        const sounds = [
            () => playBoop(audioContext),      // 뿅
            () => playDing(audioContext),      // 딩
            () => playPop(audioContext),       // 팝
            () => playChime(audioContext),     // 차임
            () => playWhoosh(audioContext),    // 휘리릭
        ];

        const soundIndex = (emoticonId - 1) % sounds.length;
        sounds[soundIndex]();

        // AudioContext 자동 정리
        setTimeout(() => audioContext.close(), 1000);
    } catch (error) {
        console.log('Web Audio not supported:', error);
    }
}

// 뿅 소리
function playBoop(ctx) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(400, ctx.currentTime + 0.1);

    gain.gain.setValueAtTime(0.5, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);

    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.2);
}

// 딩 소리
function playDing(ctx) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1200, ctx.currentTime);

    gain.gain.setValueAtTime(0.4, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);

    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.5);
}

// 팝 소리
function playPop(ctx) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.05);

    gain.gain.setValueAtTime(0.6, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);

    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.1);
}

// 차임 소리
function playChime(ctx) {
    [523, 659, 784].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.type = 'sine';
        osc.frequency.value = freq;

        const startTime = ctx.currentTime + i * 0.1;
        gain.gain.setValueAtTime(0.3, startTime);
        gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.3);

        osc.start(startTime);
        osc.stop(startTime + 0.3);
    });
}

// 휘리릭 소리
function playWhoosh(ctx) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.type = 'sawtooth';
    filter.type = 'lowpass';
    filter.frequency.value = 1000;

    osc.frequency.setValueAtTime(200, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 0.15);
    osc.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.3);

    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);

    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.3);
}

// 소리 업로드 처리
function handleSoundUpload(emoticonId, file, slot) {
    if (!file || !file.type.startsWith('audio/')) {
        showToast('오디오 파일만 업로드 가능합니다', 'error');
        return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
        state.emoticonSounds[emoticonId] = e.target.result;

        // 소리 인디케이터 업데이트
        const indicator = slot.querySelector('.sound-indicator');
        if (indicator) {
            indicator.classList.add('has-sound');
        }

        showToast(`이모티콘 ${emoticonId}에 소리가 추가되었습니다!`, 'success');

        // 바로 재생
        playEmoticonSound(emoticonId);
    };
    reader.readAsDataURL(file);
}

// ===== Download Functions =====
function downloadCharacter() {
    if (!state.characterImage) {
        showToast('다운로드할 캐릭터가 없습니다', 'error');
        return;
    }

    downloadImage(state.characterImage, 'character.png');
    showToast('캐릭터 이미지를 다운로드했습니다', 'success');
}

function downloadEmoticon(emoticon) {
    const filename = `emoticon_${emoticon.id}_${emoticon.bubble.replace(/[^가-힣a-zA-Z0-9]/g, '')}.png`;
    downloadImage(emoticon.image, filename);
    showToast(`이모티콘 ${emoticon.id}을 다운로드했습니다`, 'success');
}

// GIF 변환 함수 (컬러 지원 + 감정별 특화 애니메이션)
async function convertToGif(emoticon, button) {
    const originalText = button.textContent;
    button.textContent = '변환중...';
    button.classList.add('loading');

    try {
        // 이미지 로드
        const img = new Image();
        img.crossOrigin = 'anonymous';

        await new Promise((resolve, reject) => {
            img.onload = resolve;
            img.onerror = reject;
            img.src = emoticon.image;
        });

        // Canvas 설정
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = 360;
        canvas.height = 360;

        // 프레임들을 담을 배열
        const frames = [];
        const frameCount = 16;
        const frameDelay = 70; // 70ms per frame

        // 말풍선 텍스트와 감정에 따른 애니메이션 타입 결정
        const animType = getAnimationType(emoticon.bubble, emoticon.emotion);

        // 캐릭터 움직임 애니메이션 프레임 생성
        for (let i = 0; i < frameCount; i++) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            // 흰색 배경
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // 프레임 진행 비율 (0~1)
            const t = i / frameCount;
            const angle = t * Math.PI * 2;

            // 애니메이션 타입별 변환 적용
            applyAnimation(ctx, canvas, img, animType, t, angle, i, frameCount);

            // 프레임 저장
            frames.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
        }

        // 컬러 GIF 생성
        const gifBlob = await createColorGif(frames, canvas.width, canvas.height, frameDelay);

        // 다운로드
        const filename = `emoticon_${emoticon.id}_${emoticon.bubble.replace(/[^가-힣a-zA-Z0-9]/g, '')}.gif`;
        const url = URL.createObjectURL(gifBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        showToast(`GIF 변환 완료!`, 'success');
    } catch (error) {
        console.error('GIF conversion error:', error);
        showToast('GIF 변환 중 오류가 발생했습니다', 'error');
    } finally {
        button.textContent = originalText;
        button.classList.remove('loading');
    }
}

// 말풍선/감정에 따른 애니메이션 타입 결정
function getAnimationType(bubble, emotion) {
    const text = bubble.toLowerCase();

    // 인사/손흔들기
    if (/안녕|하이|반가|헬로|바이|잘가/.test(text)) {
        return 'wave';
    }
    // 행복/기쁨/웃음
    if (/좋[아]|최고|행복|신[나]|야호|ㅋㅋ|헤[헤헷]|굿|짱/.test(text)) {
        return 'happy_jump';
    }
    // 슬픔/울음
    if (/흑|슬[퍼픔]|우울|에휴|힘들|ㅠㅠ|ㅜㅜ/.test(text)) {
        return 'sad_nod';
    }
    // 화남/짜증
    if (/화[나]|짜증|뭐야|으악|싫|분노/.test(text)) {
        return 'angry_shake';
    }
    // 사랑/애정
    if (/사랑|좋아[해]|보고[싶]|뽀뽀|쪽|♥|❤|💕/.test(text)) {
        return 'love_pulse';
    }
    // 피곤/졸림
    if (/피곤|졸[려림]|힘들|퇴근|월요병|자[고야]/.test(text)) {
        return 'tired_sway';
    }
    // 놀람/충격
    if (/헐|대박|뭐[?!]|진짜|와우|어머|깜[짝]|놀[라랐]/.test(text)) {
        return 'surprise_bounce';
    }
    // 동의/OK
    if (/ㅇㅋ|알겠|그래|인정|ㄱㄱ|오케|넹|네/.test(text)) {
        return 'nod_yes';
    }
    // 거절/안돼
    if (/안[돼]|싫|ㄴㄴ|패스|거절|노|아니/.test(text)) {
        return 'shake_no';
    }
    // 귀여움/애교
    if (/뿌잉|에헤|냥|귀[여]|깜찍|삐짐|응앵/.test(text)) {
        return 'cute_wiggle';
    }
    // 먹기/음식
    if (/배고|맛있|냠|먹[자]|치킨|밥|맘마/.test(text)) {
        return 'chew';
    }
    // 화이팅/응원
    if (/화이팅|파이팅|힘내|응원|열일|할수있/.test(text)) {
        return 'cheer';
    }

    // 감정 기반 기본값
    switch (emotion) {
        case 'happy': return 'happy_jump';
        case 'sad': return 'sad_nod';
        case 'angry': return 'angry_shake';
        case 'love': return 'love_pulse';
        case 'tired': return 'tired_sway';
        case 'surprise': return 'surprise_bounce';
        case 'greeting': return 'wave';
        default: return 'bounce';
    }
}

// 애니메이션 적용 함수 (부위별 움직임 적용)
function applyAnimation(ctx, canvas, img, animType, t, angle, frameIndex, frameCount) {
    const w = canvas.width;
    const h = canvas.height;

    // 이미지를 부위별로 나눠서 그리기 위한 영역 정의
    // 치비 캐릭터 기준: 머리(0~45%), 몸통(45~70%), 다리(70~100%)
    const headEnd = h * 0.45;
    const bodyEnd = h * 0.70;

    // 감정별 부위 움직임 계산
    const movement = calculateBodyPartMovement(animType, angle, t);

    ctx.save();

    // === 다리 영역 그리기 (하체) ===
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, bodyEnd, w, h - bodyEnd);
    ctx.clip();

    ctx.translate(w / 2, h);
    ctx.rotate(movement.legRotate);
    ctx.translate(-w / 2 + movement.legX, -h + movement.legY);
    ctx.drawImage(img, 0, 0, w, h);
    ctx.restore();

    // === 몸통 영역 그리기 (중간) ===
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, headEnd, w, bodyEnd - headEnd);
    ctx.clip();

    ctx.translate(w / 2, bodyEnd);
    ctx.rotate(movement.bodyRotate);
    ctx.scale(movement.bodyScaleX, movement.bodyScaleY);
    ctx.translate(-w / 2 + movement.bodyX, -bodyEnd + movement.bodyY);
    ctx.drawImage(img, 0, 0, w, h);
    ctx.restore();

    // === 머리/얼굴 영역 그리기 (상체) ===
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, headEnd);
    ctx.clip();

    ctx.translate(w / 2, headEnd * 0.6);
    ctx.rotate(movement.headRotate);
    ctx.scale(movement.headScaleX, movement.headScaleY);
    ctx.translate(-w / 2 + movement.headX, -headEnd * 0.6 + movement.headY);
    ctx.drawImage(img, 0, 0, w, h);
    ctx.restore();

    ctx.restore();
}

// 감정별 부위 움직임 계산
function calculateBodyPartMovement(animType, angle, t) {
    // 기본값 (움직임 없음)
    let movement = {
        // 머리 (눈, 입 포함)
        headX: 0, headY: 0, headRotate: 0, headScaleX: 1, headScaleY: 1,
        // 몸통 (팔 포함)
        bodyX: 0, bodyY: 0, bodyRotate: 0, bodyScaleX: 1, bodyScaleY: 1,
        // 다리
        legX: 0, legY: 0, legRotate: 0
    };

    switch (animType) {
        case 'wave':
            // 손 흔들기 - 머리 고정, 몸통 기울기, 팔 움직임
            movement.headX = Math.sin(angle * 2) * 3;
            movement.headRotate = Math.sin(angle * 2) * 0.03;
            movement.bodyRotate = Math.sin(angle * 2) * 0.08;
            movement.bodyX = Math.sin(angle * 2) * 8;
            movement.legX = Math.sin(angle * 2) * 2;
            break;

        case 'happy_jump':
            // 점프 - 전체 위로, 다리 펴짐, 머리 흔들림
            const jumpPhase = Math.abs(Math.sin(angle));
            movement.headY = -jumpPhase * 15;
            movement.headScaleY = 1 + jumpPhase * 0.05;
            movement.bodyY = -jumpPhase * 18;
            movement.bodyScaleY = 1 + jumpPhase * 0.08;
            movement.legY = -jumpPhase * 20;
            movement.legRotate = Math.sin(angle * 2) * 0.05;
            break;

        case 'sad_nod':
            // 슬픔 - 머리 숙임, 어깨 처짐
            movement.headY = 8 + Math.sin(angle * 0.8) * 5;
            movement.headRotate = Math.sin(angle * 0.8) * 0.03;
            movement.bodyY = 3 + Math.sin(angle * 0.8) * 2;
            movement.bodyScaleX = 0.98;
            break;

        case 'angry_shake':
            // 화남 - 머리 빠르게 좌우, 몸 떨림
            movement.headX = Math.sin(angle * 6) * 6;
            movement.headRotate = Math.sin(angle * 6) * 0.04;
            movement.headScaleX = 1 + Math.sin(angle * 4) * 0.02;
            movement.bodyX = Math.sin(angle * 5) * 4;
            movement.bodyScaleX = 1 + Math.sin(angle * 3) * 0.03;
            movement.legX = Math.sin(angle * 4) * 2;
            break;

        case 'love_pulse':
            // 사랑 - 심장 뛰듯 전체 펄스, 머리 살짝 기울기
            const pulse = Math.sin(angle * 2);
            movement.headScaleX = 1 + pulse * 0.04;
            movement.headScaleY = 1 + pulse * 0.04;
            movement.headRotate = Math.sin(angle) * 0.05;
            movement.bodyScaleX = 1 + pulse * 0.05;
            movement.bodyScaleY = 1 + pulse * 0.05;
            break;

        case 'tired_sway':
            // 피곤 - 느리게 좌우, 머리 처짐
            movement.headY = 5 + Math.sin(angle * 0.5) * 3;
            movement.headRotate = Math.sin(angle * 0.5) * 0.06;
            movement.bodyRotate = Math.sin(angle * 0.5) * 0.04;
            movement.bodyX = Math.sin(angle * 0.5) * 5;
            break;

        case 'surprise_bounce':
            // 놀람 - 위로 튀어오름, 눈 커짐(머리 확대)
            const bouncePhase = (Math.sin(angle) + 1) / 2;
            movement.headY = -bouncePhase * 20;
            movement.headScaleX = 1 + bouncePhase * 0.08;
            movement.headScaleY = 1 + bouncePhase * 0.1;
            movement.bodyY = -bouncePhase * 15;
            movement.legY = -bouncePhase * 10;
            break;

        case 'nod_yes':
            // 끄덕끄덕 - 머리 위아래
            movement.headY = Math.sin(angle * 3) * 12;
            movement.headRotate = Math.sin(angle * 3) * 0.02;
            movement.bodyY = Math.sin(angle * 3) * 3;
            break;

        case 'shake_no':
            // 도리도리 - 머리 좌우
            movement.headRotate = Math.sin(angle * 4) * 0.12;
            movement.headX = Math.sin(angle * 4) * 5;
            movement.bodyRotate = Math.sin(angle * 4) * 0.02;
            break;

        case 'cute_wiggle':
            // 귀여운 흔들림 - 엉덩이 좌우, 머리 반대로
            movement.headX = -Math.sin(angle * 2) * 6;
            movement.headRotate = -Math.sin(angle * 2) * 0.05;
            movement.bodyX = Math.sin(angle * 2) * 8;
            movement.bodyRotate = Math.sin(angle * 2) * 0.06;
            movement.legX = Math.sin(angle * 2) * 10;
            movement.legRotate = Math.sin(angle * 2) * 0.04;
            break;

        case 'chew':
            // 오물오물 - 머리(입) 빠르게 상하, 볼 부풀기
            movement.headY = Math.sin(angle * 6) * 4;
            movement.headScaleX = 1 + Math.sin(angle * 5) * 0.04;
            movement.headScaleY = 1 - Math.sin(angle * 5) * 0.03;
            movement.bodyY = Math.sin(angle * 6) * 1;
            break;

        case 'cheer':
            // 화이팅 - 점프하며 팔 들기 (몸 늘어남)
            const cheerPhase = Math.abs(Math.sin(angle * 1.5));
            movement.headY = -cheerPhase * 12;
            movement.headRotate = Math.sin(angle * 3) * 0.04;
            movement.bodyY = -cheerPhase * 10;
            movement.bodyScaleY = 1 + cheerPhase * 0.08;
            movement.legY = -cheerPhase * 8;
            movement.legRotate = Math.sin(angle * 2) * 0.03;
            break;

        case 'bounce':
        default:
            // 기본 바운스 - 전체 통통
            movement.headY = Math.sin(angle) * 8;
            movement.headRotate = Math.sin(angle) * 0.03;
            movement.bodyY = Math.sin(angle) * 6;
            movement.bodyScaleX = 1 + Math.sin(angle * 2) * 0.02;
            movement.bodyScaleY = 1 - Math.sin(angle * 2) * 0.02;
            movement.legY = Math.sin(angle) * 4;
            break;
    }

    return movement;
}

// 컬러 GIF 인코더 (256색 팔레트 추출)
function createColorGif(frames, width, height, delay) {
    return new Promise((resolve) => {
        // 첫 프레임에서 컬러 팔레트 추출
        const palette = extractColorPalette(frames[0].data, 256);

        const gif = [];

        // GIF89a 시그니처
        gif.push(0x47, 0x49, 0x46, 0x38, 0x39, 0x61);

        // 논리적 화면 디스크립터
        gif.push(width & 0xFF, (width >> 8) & 0xFF);
        gif.push(height & 0xFF, (height >> 8) & 0xFF);
        gif.push(0xF7, 0x00, 0x00); // 256색 글로벌 컬러 테이블

        // 글로벌 컬러 테이블 (추출된 팔레트 사용)
        for (let i = 0; i < 256; i++) {
            if (i < palette.length) {
                gif.push(palette[i][0], palette[i][1], palette[i][2]);
            } else {
                gif.push(255, 255, 255); // 남는 슬롯은 흰색
            }
        }

        // 애플리케이션 확장 (NETSCAPE2.0 - 무한 루프)
        gif.push(0x21, 0xFF, 0x0B);
        gif.push(0x4E, 0x45, 0x54, 0x53, 0x43, 0x41, 0x50, 0x45, 0x32, 0x2E, 0x30);
        gif.push(0x03, 0x01, 0x00, 0x00, 0x00);

        // 각 프레임
        for (const frame of frames) {
            // 그래픽 컨트롤 확장
            gif.push(0x21, 0xF9, 0x04, 0x04);
            const delayCs = Math.round(delay / 10);
            gif.push(delayCs & 0xFF, (delayCs >> 8) & 0xFF);
            gif.push(0x00, 0x00);

            // 이미지 디스크립터
            gif.push(0x2C);
            gif.push(0x00, 0x00, 0x00, 0x00);
            gif.push(width & 0xFF, (width >> 8) & 0xFF);
            gif.push(height & 0xFF, (height >> 8) & 0xFF);
            gif.push(0x00);

            // 이미지 데이터 (LZW 압축)
            const minCodeSize = 8;
            gif.push(minCodeSize);

            // 픽셀을 팔레트 인덱스로 변환 (컬러 매칭)
            const imageData = frame.data;
            const pixels = [];
            for (let i = 0; i < imageData.length; i += 4) {
                const r = imageData[i];
                const g = imageData[i + 1];
                const b = imageData[i + 2];
                pixels.push(findClosestColor(r, g, b, palette));
            }

            const compressed = lzwEncode(pixels, minCodeSize);

            // 서브 블록으로 분할
            let pos = 0;
            while (pos < compressed.length) {
                const blockSize = Math.min(255, compressed.length - pos);
                gif.push(blockSize);
                for (let j = 0; j < blockSize; j++) {
                    gif.push(compressed[pos + j]);
                }
                pos += blockSize;
            }
            gif.push(0x00); // 블록 종료
        }

        // GIF 트레일러
        gif.push(0x3B);

        resolve(new Blob([new Uint8Array(gif)], { type: 'image/gif' }));
    });
}

// 이미지에서 256색 팔레트 추출 (중앙값 컷 알고리즘 간소화)
function extractColorPalette(imageData, maxColors) {
    const colorMap = new Map();

    // 픽셀 색상 수집 (샘플링)
    for (let i = 0; i < imageData.length; i += 16) { // 4픽셀마다 샘플링
        const r = imageData[i] >> 3 << 3; // 양자화
        const g = imageData[i + 1] >> 3 << 3;
        const b = imageData[i + 2] >> 3 << 3;
        const key = (r << 16) | (g << 8) | b;
        colorMap.set(key, (colorMap.get(key) || 0) + 1);
    }

    // 빈도순 정렬하여 상위 색상 선택
    const sortedColors = [...colorMap.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, maxColors);

    const palette = sortedColors.map(([color]) => [
        (color >> 16) & 0xFF,
        (color >> 8) & 0xFF,
        color & 0xFF
    ]);

    // 팔레트가 부족하면 기본 색상 추가
    while (palette.length < maxColors) {
        const gray = Math.floor((palette.length / maxColors) * 255);
        palette.push([gray, gray, gray]);
    }

    return palette;
}

// 가장 가까운 팔레트 색상 찾기
function findClosestColor(r, g, b, palette) {
    let minDist = Infinity;
    let bestIndex = 0;

    for (let i = 0; i < palette.length; i++) {
        const pr = palette[i][0];
        const pg = palette[i][1];
        const pb = palette[i][2];

        // 유클리드 거리 (가중치 적용)
        const dist = (r - pr) ** 2 * 0.299 +
            (g - pg) ** 2 * 0.587 +
            (b - pb) ** 2 * 0.114;

        if (dist < minDist) {
            minDist = dist;
            bestIndex = i;
        }
    }

    return bestIndex;
}

// LZW 인코더
function lzwEncode(data, minCodeSize) {
    const clearCode = 1 << minCodeSize;
    const eoiCode = clearCode + 1;

    let codeSize = minCodeSize + 1;
    let nextCode = eoiCode + 1;

    const dictionary = new Map();
    for (let i = 0; i < clearCode; i++) {
        dictionary.set(String.fromCharCode(i), i);
    }

    const output = [];
    let bitBuffer = 0;
    let bitCount = 0;

    const writeBits = (code, bits) => {
        bitBuffer |= code << bitCount;
        bitCount += bits;
        while (bitCount >= 8) {
            output.push(bitBuffer & 0xFF);
            bitBuffer >>= 8;
            bitCount -= 8;
        }
    };

    writeBits(clearCode, codeSize);

    let current = String.fromCharCode(data[0]);

    for (let i = 1; i < data.length; i++) {
        const next = String.fromCharCode(data[i]);
        const combined = current + next;

        if (dictionary.has(combined)) {
            current = combined;
        } else {
            writeBits(dictionary.get(current), codeSize);

            if (nextCode < 4096) {
                dictionary.set(combined, nextCode);
                nextCode++;

                if (nextCode > (1 << codeSize) && codeSize < 12) {
                    codeSize++;
                }
            }

            current = next;
        }
    }

    writeBits(dictionary.get(current), codeSize);
    writeBits(eoiCode, codeSize);

    if (bitCount > 0) {
        output.push(bitBuffer & 0xFF);
    }

    return output;
}

async function downloadAllEmoticons() {
    if (state.emoticons.length === 0) {
        showToast('다운로드할 이모티콘이 없습니다', 'error');
        return;
    }

    showToast('ZIP 파일 생성 중...', 'success');

    try {
        const zip = new JSZip();
        const folder = zip.folder('emoticons');

        // 캐릭터 이미지 추가
        if (state.characterImage) {
            const charData = state.characterImage.split(',')[1];
            folder.file('character.png', charData, { base64: true });
        }

        // 이모티콘 추가
        for (const emoticon of state.emoticons) {
            const data = emoticon.image.split(',')[1];
            const filename = `emoticon_${String(emoticon.id).padStart(2, '0')}_${emoticon.bubble.replace(/[^가-힣a-zA-Z0-9]/g, '')}.png`;
            folder.file(filename, data, { base64: true });
        }

        const content = await zip.generateAsync({ type: 'blob' });
        const url = URL.createObjectURL(content);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'kakao_emoticons.zip';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        showToast('전체 이모티콘을 다운로드했습니다', 'success');
    } catch (error) {
        console.error('ZIP download error:', error);
        showToast('ZIP 파일 생성 중 오류가 발생했습니다', 'error');
    }
}

function downloadImage(dataUrl, filename) {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// ===== UI Helpers =====
function showLoading(show, message = '로딩 중...') {
    state.isLoading = show;

    if (show) {
        elements.loadingState.classList.remove('hidden');
        elements.loadingState.querySelector('.loading-text').textContent = message;
        elements.loadingProgress.textContent = '';
        elements.initialState.classList.add('hidden');
    } else {
        elements.loadingState.classList.add('hidden');
    }
}

function showToast(message, type = 'success') {
    elements.toast.textContent = message;
    elements.toast.className = `toast ${type} show`;

    setTimeout(() => {
        elements.toast.classList.remove('show');
    }, 3000);
}

function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// ===== Proposal Info Generation =====
async function generateProposalInfo() {
    const concept = elements.emoticonConcept.value.trim();
    const button = document.getElementById('generateProposalInfo');
    const contentDiv = document.getElementById('proposalInfoContent');

    if (!checkApiKey()) return;

    if (!concept) {
        showToast('먼저 이모티콘 컨셉을 입력해주세요', 'error');
        return;
    }

    // 로딩 상태
    button.textContent = '생성 중...';
    button.classList.add('loading');
    button.disabled = true;

    try {
        const prompt = `당신은 카카오톡 이모티콘 스튜디오 제안용 정보를 작성하는 전문가입니다.

이모티콘 컨셉: "${concept}"

다음 형식으로 이모티콘 제안 정보를 생성해주세요. 각 항목의 글자 수 제한을 반드시 지켜주세요:

1. 이모티콘명 (국문): 22자 이내, 한글로 귀엽고 기억에 남는 이름
2. 이모티콘명 (영문): 36자 이내, 영문으로 간결하고 검색하기 좋은 이름
3. 이모티콘 설명: 200자 이내, 이모티콘의 특징과 활용 상황을 매력적으로 설명

JSON 형식으로만 응답해주세요:
{
  "nameKr": "국문 이름",
  "nameEn": "English Name",
  "description": "이모티콘 설명"
}`;

        const response = await callGeminiTextAPI(prompt);

        // JSON 파싱
        const jsonMatch = response.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
            const info = JSON.parse(jsonMatch[0]);
            displayProposalInfo(info);
            showToast('제안 정보가 생성되었습니다!', 'success');
        } else {
            throw new Error('응답 형식 오류');
        }
    } catch (error) {
        console.error('Proposal info generation error:', error);
        showToast('제안 정보 생성 중 오류가 발생했습니다', 'error');
    } finally {
        button.textContent = '✨ 제안 정보 생성하기';
        button.classList.remove('loading');
        button.disabled = false;
    }
}

function displayProposalInfo(info) {
    const contentDiv = document.getElementById('proposalInfoContent');

    const krLength = info.nameKr?.length || 0;
    const enLength = info.nameEn?.length || 0;
    const descLength = info.description?.length || 0;

    contentDiv.innerHTML = `
        <div class="proposal-item">
            <div class="proposal-label">
                <strong>📌 이모티콘명 (국문)</strong>
                <span class="proposal-char-count ${krLength > 22 ? 'over' : ''}">${krLength}/22자</span>
            </div>
            <div class="proposal-value">
                <span class="proposal-text">${info.nameKr || '-'}</span>
                <button class="btn-copy-proposal" onclick="copyProposalText('${(info.nameKr || '').replace(/'/g, "\\'")}')">복사</button>
            </div>
        </div>
        <div class="proposal-item">
            <div class="proposal-label">
                <strong>📌 이모티콘명 (영문)</strong>
                <span class="proposal-char-count ${enLength > 36 ? 'over' : ''}">${enLength}/36자</span>
            </div>
            <div class="proposal-value">
                <span class="proposal-text">${info.nameEn || '-'}</span>
                <button class="btn-copy-proposal" onclick="copyProposalText('${(info.nameEn || '').replace(/'/g, "\\'")}')">복사</button>
            </div>
        </div>
        <div class="proposal-item">
            <div class="proposal-label">
                <strong>📝 이모티콘 설명</strong>
                <span class="proposal-char-count ${descLength > 200 ? 'over' : ''}">${descLength}/200자</span>
            </div>
            <div class="proposal-value">
                <span class="proposal-text">${info.description || '-'}</span>
                <button class="btn-copy-proposal" onclick="copyProposalText(\`${(info.description || '').replace(/`/g, "\\`")}\`)">복사</button>
            </div>
        </div>
    `;
}

function copyProposalText(text) {
    navigator.clipboard.writeText(text).then(() => {
        showToast('클립보드에 복사되었습니다!', 'success');
    }).catch(() => {
        showToast('복사 실패', 'error');
    });
}

// ===== Start App =====
document.addEventListener('DOMContentLoaded', init);

