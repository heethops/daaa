// 데이터 관리
const DataManager = {
    // LocalStorage에서 데이터 로드
    loadData() {
        const data = localStorage.getItem('diaryData');
        // null, undefined, "undefined" 문자열 체크
        if (!data || data === 'undefined' || data === 'null') {
            return {
                entries: {},
                todos: [],
                completedTodos: [],
                history: {},
                historyIndex: -1
            };
        }
        try {
            return JSON.parse(data);
        } catch (error) {
            console.error('JSON 파싱 오류:', error);
            // 오류 발생 시 기본 데이터 반환
            return {
                entries: {},
                todos: [],
                completedTodos: [],
                history: {},
                historyIndex: -1
            };
        }
    },

    // LocalStorage에 데이터 저장
    saveData(data) {
        localStorage.setItem('diaryData', JSON.stringify(data));
    },

    // 일기 엔트리 가져오기
    getEntry(date) {
        const data = this.loadData();
        return data.entries[date] || {
            diary: '',
            song: '',
            place: '',
            food: '',
            word: '',
            gratitude: ['', '', ''],
            media: {
                diary: [],
                song: [],
                place: [],
                food: [],
                word: []
            }
        };
    },

    // 일기 엔트리 저장
    saveEntry(date, entry) {
        const data = this.loadData();
        data.entries[date] = entry;
        this.saveData(data);
    },

    // 특정 섹션 업데이트
    updateSection(date, section, content) {
        const entry = this.getEntry(date);
        entry[section] = content;
        this.saveEntry(date, entry);
    },

    // 미디어 추가
    addMedia(date, section, mediaItem) {
        const entry = this.getEntry(date);
        if (!entry.media) entry.media = {};
        if (!entry.media[section]) entry.media[section] = [];
        entry.media[section].push(mediaItem);
        this.saveEntry(date, entry);
    },

    // 미디어 삭제
    removeMedia(date, section, index) {
        const entry = this.getEntry(date);
        if (entry.media && entry.media[section]) {
            entry.media[section].splice(index, 1);
            this.saveEntry(date, entry);
        }
    },

    // 미디어 업데이트 (크기 조절)
    updateMedia(date, section, index, mediaItem) {
        const entry = this.getEntry(date);
        if (entry.media && entry.media[section]) {
            entry.media[section][index] = mediaItem;
            this.saveEntry(date, entry);
        }
    },

    // 감사한 일 추가
    addGratitude(date, text) {
        const entry = this.getEntry(date);
        if (!entry.gratitude) entry.gratitude = [];
        entry.gratitude.push(text);
        this.saveEntry(date, entry);
    },

    // 감사한 일 삭제
    removeGratitude(date, index) {
        const entry = this.getEntry(date);
        if (entry.gratitude) {
            entry.gratitude.splice(index, 1);
            this.saveEntry(date, entry);
        }
    },

    // 감사한 일 업데이트
    updateGratitude(date, index, text) {
        const entry = this.getEntry(date);
        if (entry.gratitude) {
            entry.gratitude[index] = text;
            this.saveEntry(date, entry);
        }
    },

    // 일기가 있는 날짜 목록
    getDatesWithEntries() {
        const data = this.loadData();
        return Object.keys(data.entries).filter(date => {
            const entry = data.entries[date];
            return entry.diary || entry.song || entry.place || entry.food || entry.word || 
                   (entry.gratitude && entry.gratitude.some(item => item && item.trim() !== ''));
        });
    },

    // Todo 관련
    getTodos() {
        const data = this.loadData();
        return data.todos || [];
    },

    saveTodos(todos) {
        const data = this.loadData();
        data.todos = todos;
        this.saveData(data);
    },

    getCompletedTodos() {
        const data = this.loadData();
        return data.completedTodos || [];
    },

    saveCompletedTodos(completedTodos) {
        const data = this.loadData();
        data.completedTodos = completedTodos;
        this.saveData(data);
    },

    // 히스토리 관리 (Undo/Redo) - 날짜별로 관리
    saveHistory(date, entry) {
        const data = this.loadData();
        if (!data.history) data.history = {};
        if (!data.history[date]) {
            data.history[date] = [];
            data.historyIndex = {};
        }
        if (!data.historyIndex[date]) data.historyIndex[date] = -1;
        
        const history = data.history[date];
        const historyIndex = data.historyIndex[date];
        
        // 현재 인덱스 이후의 히스토리 제거
        data.history[date] = history.slice(0, historyIndex + 1);
        data.history[date].push(JSON.parse(JSON.stringify(entry)));
        data.historyIndex[date] = data.history[date].length - 1;
        
        // 히스토리 최대 50개로 제한
        if (data.history[date].length > 50) {
            data.history[date].shift();
            data.historyIndex[date]--;
        }
        
        this.saveData(data);
    },

    getHistory(date, offset) {
        const data = this.loadData();
        if (!data.history || !data.history[date] || data.history[date].length === 0) return null;
        if (!data.historyIndex) data.historyIndex = {};
        if (!data.historyIndex[date]) data.historyIndex[date] = -1;
        
        const newIndex = data.historyIndex[date] + offset;
        if (newIndex < 0 || newIndex >= data.history[date].length) return null;
        data.historyIndex[date] = newIndex;
        this.saveData(data);
        return data.history[date][newIndex];
    }
};

// 날짜 유틸리티
const DateUtils = {
    formatDate(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}.${month}.${day}`;
    },

    parseDate(dateString) {
        const [year, month, day] = dateString.split('.').map(Number);
        return new Date(year, month - 1, day);
    },

    getToday() {
        return this.formatDate(new Date());
    },

    // D-day 계산
    calculateDday(targetDateString) {
        const target = this.parseDate(targetDateString);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        target.setHours(0, 0, 0, 0);
        const diff = Math.ceil((target - today) / (1000 * 60 * 60 * 24));
        return diff;
    }
};

// 현재 상태
let currentDate = DateUtils.getToday();
let currentSection = 'diary';
let editingTodoId = null;
let currentMediaSection = null;
let currentMediaDate = null;

// 화면 전환
function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });
    document.getElementById(screenId).classList.add('active');
}

// 캘린더 렌더링
function renderCalendar(year, month) {
    const calendarGrid = document.getElementById('calendar-grid');
    calendarGrid.innerHTML = '';

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay());

    const datesWithEntries = DataManager.getDatesWithEntries();
    const today = DateUtils.getToday();

    // 요일 헤더
    const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
    weekdays.forEach(day => {
        const dayHeader = document.createElement('div');
        dayHeader.className = 'calendar-day-header';
        dayHeader.textContent = day;
        dayHeader.style.fontWeight = 'bold';
        dayHeader.style.textAlign = 'center';
        dayHeader.style.padding = '8px 0';
        dayHeader.style.borderBottom = '1px solid #e0e0e0';
        dayHeader.style.marginBottom = '2px';
        calendarGrid.appendChild(dayHeader);
    });

    // 날짜 그리드 - 해당 월의 날짜만 표시
    const daysInMonth = lastDay.getDate();
    const firstDayOfWeek = firstDay.getDay();
    
    // 첫 주의 빈 칸
    for (let i = 0; i < firstDayOfWeek; i++) {
        const emptyDay = document.createElement('div');
        emptyDay.className = 'calendar-day';
        calendarGrid.appendChild(emptyDay);
    }
    
    // 해당 월의 날짜들
    for (let day = 1; day <= daysInMonth; day++) {
        const dayDate = new Date(year, month, day);
        const dayElement = document.createElement('div');
        dayElement.className = 'calendar-day';
        dayElement.textContent = day;

        const dateString = DateUtils.formatDate(dayDate);
        if (dateString === today) {
            dayElement.classList.add('today');
        }
        if (datesWithEntries.includes(dateString)) {
            dayElement.classList.add('has-entry');
        }

        dayElement.addEventListener('click', () => {
            showDiaryScreen(dateString);
        });

        calendarGrid.appendChild(dayElement);
    }

    // 월/년 표시 - 년도와 월 따로 인라인 편집
    const monthYear = document.getElementById('calendar-month-year');
    monthYear.innerHTML = `<span class="year-editable" data-year="${year}">${year}</span>년&nbsp;<span class="month-editable" data-month="${month + 1}">${month + 1}</span>월`;
    monthYear.style.cursor = 'pointer';
    
    const yearSpan = monthYear.querySelector('.year-editable');
    const monthSpan = monthYear.querySelector('.month-editable');
    
    yearSpan.onclick = (e) => {
        e.stopPropagation();
        yearSpan.contentEditable = 'true';
        yearSpan.focus();
        const selectText = () => {
            const range = document.createRange();
            range.selectNodeContents(yearSpan);
            const selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(range);
        };
        setTimeout(selectText, 0);
    };
    
    yearSpan.onblur = () => {
        const newYear = parseInt(yearSpan.textContent.trim());
        if (!isNaN(newYear) && newYear >= 1900 && newYear <= 2100) {
            currentCalendarDate.setFullYear(newYear);
            renderCalendar(newYear, month);
        } else {
            yearSpan.textContent = year;
        }
        yearSpan.contentEditable = 'false';
    };
    
    yearSpan.onkeydown = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            yearSpan.blur();
        } else if (e.key === 'Escape') {
            e.preventDefault();
            yearSpan.textContent = year;
            yearSpan.contentEditable = 'false';
        }
    };
    
    monthSpan.onclick = (e) => {
        e.stopPropagation();
        monthSpan.contentEditable = 'true';
        monthSpan.focus();
        const selectText = () => {
            const range = document.createRange();
            range.selectNodeContents(monthSpan);
            const selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(range);
        };
        setTimeout(selectText, 0);
    };
    
    monthSpan.onblur = () => {
        const newMonth = parseInt(monthSpan.textContent.trim()) - 1;
        if (!isNaN(newMonth) && newMonth >= 0 && newMonth <= 11) {
            currentCalendarDate.setMonth(newMonth);
            renderCalendar(year, newMonth);
        } else {
            monthSpan.textContent = month + 1;
        }
        monthSpan.contentEditable = 'false';
    };
    
    monthSpan.onkeydown = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            monthSpan.blur();
        } else if (e.key === 'Escape') {
            e.preventDefault();
            monthSpan.textContent = month + 1;
            monthSpan.contentEditable = 'false';
        }
    };
}

// 캘린더 초기화
let currentCalendarDate = new Date();
function alignRightSidebar() {
    const calendarSection = document.querySelector('.calendar-section');
    const rightSidebar = document.querySelector('.right-sidebar');
    if (calendarSection && rightSidebar) {
        const calendarRect = calendarSection.getBoundingClientRect();
        const containerRect = document.querySelector('.main-container').getBoundingClientRect();
        const topOffset = calendarRect.top - containerRect.top;
        rightSidebar.style.top = topOffset + 'px';
        rightSidebar.style.transform = 'none';
    }
}

function initCalendar() {
    renderCalendar(currentCalendarDate.getFullYear(), currentCalendarDate.getMonth());
    
    // 오른쪽 사이드바를 캘린더 상단에 맞춤
    setTimeout(alignRightSidebar, 0);

    document.getElementById('prev-month').addEventListener('click', () => {
        const newDate = new Date(currentCalendarDate);
        newDate.setMonth(newDate.getMonth() - 1);
        currentCalendarDate = newDate;
        renderCalendar(currentCalendarDate.getFullYear(), currentCalendarDate.getMonth());
        setTimeout(alignRightSidebar, 0);
    });

    document.getElementById('next-month').addEventListener('click', () => {
        const newDate = new Date(currentCalendarDate);
        newDate.setMonth(newDate.getMonth() + 1);
        currentCalendarDate = newDate;
        renderCalendar(currentCalendarDate.getFullYear(), currentCalendarDate.getMonth());
        setTimeout(alignRightSidebar, 0);
    });
}

// 일기장 화면 표시
function showDiaryScreen(date) {
    currentDate = date;
    showScreen('diary-screen');
    loadDiaryEntry(date);
}

// 일기장 엔트리 로드
function loadDiaryEntry(date) {
    const entry = DataManager.getEntry(date);
    
    // 날짜 표시
    document.getElementById('diary-date').textContent = date;
    
    // 각 섹션 로드
    document.getElementById('diary-text').value = entry.diary || '';
    document.getElementById('song-text').value = entry.song || '';
    document.getElementById('place-text').value = entry.place || '';
    document.getElementById('food-text').value = entry.food || '';
    document.getElementById('word-text').value = entry.word || '';
    
    // 감사한 일 로드 (배열이면 줄바꿈으로 join, 문자열이면 그대로 사용)
    let gratitudeValue = '';
    if (entry.gratitude) {
        if (Array.isArray(entry.gratitude)) {
            // 기존 배열 형식: 줄바꿈으로 join
            gratitudeValue = entry.gratitude.filter(item => item && item.trim()).join('\n');
        } else {
            // 문자열 형식: 그대로 사용
            gratitudeValue = entry.gratitude;
        }
    }
    document.getElementById('gratitude-text').value = gratitudeValue;

    // 미디어 로드
    renderMedia('diary', entry.media?.diary || []);
    renderMedia('song', entry.media?.song || []);
    renderMedia('place', entry.media?.place || []);
    renderMedia('food', entry.media?.food || []);
    renderMedia('word', entry.media?.word || []);
    
    // 모든 textarea 높이 자동 조절 (로드 후)
    const sections = ['diary', 'song', 'place', 'food', 'word', 'gratitude'];
    sections.forEach(section => {
        const input = document.getElementById(`${section}-text`);
        if (input) {
            // 높이 자동 조절
            input.style.height = 'auto';
            input.style.height = input.scrollHeight + 'px';
        }
    });

    // 히스토리 초기화 (날짜별) - 첫 로드 시에만 저장
    const data = DataManager.loadData();
    if (!data.history || !data.history[date] || data.history[date].length === 0) {
        DataManager.saveHistory(date, entry);
    }
}


// 미디어 렌더링
function renderMedia(section, mediaList) {
    const container = document.getElementById(`${section}-media`);
    container.innerHTML = '';

    mediaList.forEach((media, index) => {
        const mediaDiv = document.createElement('div');
        mediaDiv.className = 'media-item';
        mediaDiv.style.position = 'relative';
        mediaDiv.style.display = 'inline-block';
        mediaDiv.style.marginRight = '10px';
        mediaDiv.style.marginBottom = '10px';

        if (media.type === 'image') {
            const img = document.createElement('img');
            img.style.display = 'block';
            img.style.objectFit = 'contain'; // 비율 유지
            
            // 이미지 크기 설정 함수
            const setImageSize = () => {
                if (media.width && media.height) {
                    // 저장된 크기가 있으면 저장된 크기 사용
                    img.style.width = media.width;
                    img.style.height = media.height;
                    
                    // 저장된 컨테이너 위치 적용
                    const container = document.getElementById(`${section}-media`);
                    if (container) {
                        if (media.containerLeft) {
                            container.style.left = media.containerLeft;
                            container.style.right = 'auto';
                        } else if (media.containerRight) {
                            container.style.right = media.containerRight;
                            container.style.left = 'auto';
                        } else {
                            // 저장된 위치가 없으면 기본값 사용
                            const isLeftSection = section === 'song' || section === 'food';
                            if (isLeftSection) {
                                container.style.left = '-210px';
                                container.style.right = 'auto';
                            } else {
                                container.style.right = '-130px';
                                container.style.left = 'auto';
                            }
                        }
                    }
                } else {
                    // 저장된 크기가 없으면 원본 비율로 초기 크기 설정
                    const aspectRatio = img.naturalWidth / img.naturalHeight;
                    const defaultWidth = 200;
                    const defaultHeight = defaultWidth / aspectRatio;
                    img.style.width = defaultWidth + 'px';
                    img.style.height = defaultHeight + 'px';
                    
                    // 저장된 크기 업데이트
                    const entry = DataManager.getEntry(currentDate);
                    if (entry.media && entry.media[section] && entry.media[section][index]) {
                        entry.media[section][index].width = defaultWidth + 'px';
                        entry.media[section][index].height = defaultHeight + 'px';
                        DataManager.saveEntry(currentDate, entry);
                    }
                }
            };
            
            // 이미지 로드 후 크기 설정
            img.onload = setImageSize;
            
            // 이미지 소스 설정
            img.src = media.url;
            
            // 이미지가 이미 로드되어 있는 경우 (캐시)
            if (img.complete) {
                setImageSize();
            }
            
            mediaDiv.appendChild(img);
            makeResizable(img, section, index);
            
            // 이미지 더블 클릭 시 확대 모달
            img.addEventListener('dblclick', () => {
                showImageModal(media.originalUrl || media.url);
            });
            
            // 이미지 더블 클릭 시 확대 모달
            img.addEventListener('dblclick', () => {
                showImageModal(media.originalUrl || media.url);
            });
        } else if (media.type === 'spotify') {
            // Spotify 임베드 - 공식 embed 사용
            let spotifyId = media.spotifyId;
            let spotifyType = media.spotifyType || 'track'; // track, album, playlist, episode
            let spotifyUrl = media.url;
            
            // URL에서 ID와 타입 추출
            if (!spotifyId && media.url) {
                const spotifyRegex = /open\.spotify\.com\/(track|album|playlist|episode)\/([a-zA-Z0-9]+)/;
                const match = media.url.match(spotifyRegex);
                if (match) {
                    spotifyType = match[1];
                    spotifyId = match[2];
                }
            }
            
            if (!spotifyId) {
                console.error('Spotify ID를 찾을 수 없습니다.');
                return;
            }
            
            // Spotify 공식 embed URL - compact 모드 사용 (더 작은 크기, 잘림 방지)
            // Spotify embed 최소 크기: 트랙 300x80, 앨범/플레이리스트 300x380
            // compact 모드로 더 작게 만들 수 있지만, 최소 크기는 유지해야 함
            const embedUrl = `https://open.spotify.com/embed/${spotifyType}/${spotifyId}?utm_source=generator&theme=0`;
            
            const iframe = document.createElement('iframe');
            iframe.src = embedUrl;
            // Spotify 최소 크기 유지 (잘림 방지)
            // 트랙은 더 작게, 앨범/플레이리스트는 기본 크기
            const isTrack = spotifyType === 'track';
            iframe.width = media.width ? parseInt(media.width) : 300;
            iframe.height = media.height ? parseInt(media.height) : (isTrack ? 200 : 352); // 트랙은 200px (잘림 방지), 앨범/플레이리스트는 기본
            iframe.frameBorder = '0';
            iframe.allowFullscreen = false;
            iframe.setAttribute('allow', 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture');
            iframe.style.display = 'block';
            iframe.style.border = 'none';
            iframe.style.borderRadius = '12px';
            iframe.style.position = 'relative';
            
            // 저장된 컨테이너 위치 적용
            const container = document.getElementById(`${section}-media`);
            if (container) {
                const isLeftSection = section === 'song' || section === 'food';
                if (isLeftSection) {
                    if (media.containerLeft) {
                        container.style.left = media.containerLeft;
                    } else {
                        container.style.left = '-310px';
                    }
                    container.style.right = 'auto';
                } else {
                    if (media.containerRight) {
                        container.style.right = media.containerRight;
                    } else {
                        container.style.right = '-130px';
                    }
                    container.style.left = 'auto';
                }
            }
            
            mediaDiv.appendChild(iframe);
            makeResizable(iframe, section, index);
            
            // Spotify X 버튼 추가
            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'delete-media-btn';
            deleteBtn.textContent = '×';
            
            const isLeftSection = section === 'song' || section === 'food';
            if (isLeftSection) {
                deleteBtn.style.left = '-10px';
                deleteBtn.style.right = 'auto';
            } else {
                deleteBtn.style.right = '-10px';
                deleteBtn.style.left = 'auto';
            }
            
            deleteBtn.addEventListener('click', () => {
                if (!window.isLoadingHistory) {
                    DataManager.removeMedia(currentDate, section, index);
                    renderMedia(section, DataManager.getEntry(currentDate).media?.[section] || []);
                    const entry = DataManager.getEntry(currentDate);
                    DataManager.saveHistory(currentDate, entry);
                }
            });
            mediaDiv.appendChild(deleteBtn);
        }

        // 우클릭 메뉴 추가
        mediaDiv.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            showMediaContextMenu(e.clientX, e.clientY, section, index);
        });

        container.appendChild(mediaDiv);
    });
}

// 미디어 크기 조절 가능하게 만들기
function makeResizable(element, section, index) {
    let isResizing = false;
    let startX, startY, startWidth, startHeight, startAspectRatio;
    let startElementLeft = 0, startElementRight = 0;

    // 리사이즈 핸들 추가 - 섹션에 따라 위치 다르게
    const resizeHandle = document.createElement('div');
    resizeHandle.className = 'resize-handle';
    
    // 노래/음식은 좌측 하단, 일기/장소/한마디는 우측 하단
    const isLeftHandle = section === 'song' || section === 'food';
    const handlePosition = isLeftHandle ? 'bottom: 0; left: 0;' : 'bottom: 0; right: 0;';
    const cursorType = isLeftHandle ? 'nesw-resize' : 'nwse-resize';
    
    resizeHandle.style.cssText = `position: absolute; ${handlePosition} width: 20px; height: 20px; background-color: transparent; cursor: ${cursorType}; border-radius: 4px 0 4px 0; z-index: 10;`;
    
    const mediaItem = element.parentElement; // media-item div
    if (!mediaItem.style.position) {
        mediaItem.style.position = 'relative';
    }
    mediaItem.appendChild(resizeHandle);

    const handleMouseDown = (e) => {
        isResizing = true;
        startX = e.clientX;
        startY = e.clientY;
        
        // 현재 크기 가져오기
        const rect = element.getBoundingClientRect();
        startWidth = rect.width;
        startHeight = rect.height;
        
        // media-container 찾기
        const mediaContainer = mediaItem.closest('.media-container');
        const containerRect = mediaContainer ? mediaContainer.getBoundingClientRect() : null;
        
        // 컨테이너의 초기 위치 저장
        if (containerRect) {
            if (isLeftHandle) {
                // 노래/음식: 컨테이너의 left 값 저장
                // Spotify인 경우 -310px, 이미지인 경우 -210px
                const entry = DataManager.getEntry(currentDate);
                const media = entry.media?.[section]?.[index];
                const isSpotify = media && media.type === 'spotify';
                const defaultLeft = isSpotify ? -310 : -210;
                
                const computedLeft = window.getComputedStyle(mediaContainer).left;
                startElementLeft = computedLeft === 'auto' ? defaultLeft : parseInt(computedLeft) || defaultLeft;
            } else {
                // 일기/장소/한마디: 컨테이너의 right 값 저장 (기본값 -130px)
                const computedRight = window.getComputedStyle(mediaContainer).right;
                startElementRight = computedRight === 'auto' ? -130 : parseInt(computedRight) || -130;
            }
        }
        
        // 원본 비율 계산
        if (element.tagName === 'IMG' && element.naturalWidth && element.naturalHeight) {
            startAspectRatio = element.naturalWidth / element.naturalHeight;
        } else {
            startAspectRatio = startWidth / startHeight;
        }
        
        e.preventDefault();
        e.stopPropagation();
    };

    const handleMouseMove = (e) => {
        if (isResizing) {
            const deltaX = e.clientX - startX;
            const deltaY = e.clientY - startY;
            
            // 대각선 거리 계산
            const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
            const originalDiagonal = Math.sqrt(startWidth * startWidth + startHeight * startHeight);
            
            // 스케일 계산 - 방향 고려
            let scale;
            if (isLeftHandle) {
                // 노래/음식: 오른쪽 핸들, 오른쪽 아래로 드래그하면 확대
                const direction = (deltaX + deltaY) >= 0 ? 1 : -1;
                scale = 1 + (direction * distance / originalDiagonal);
            } else {
                // 일기/장소/한마디: 왼쪽 핸들, 왼쪽 아래로 드래그하면 확대
                const direction = (-deltaX + deltaY) >= 0 ? 1 : -1;
                scale = 1 + (direction * distance / originalDiagonal);
            }
            
            // 비율 유지하면서 가로와 세로 동시에 조절
            const newWidth = startWidth * scale;
            const newHeight = newWidth / startAspectRatio;
            
            // 크기 설정
            element.style.width = newWidth + 'px';
            element.style.height = newHeight + 'px';
            element.style.maxWidth = 'none';
            element.style.maxHeight = 'none';
            element.style.minWidth = 'none';
            element.style.minHeight = 'none';
            
            // 위치 고정: media-container의 위치 조정
            const mediaContainer = mediaItem.closest('.media-container');
            if (mediaContainer) {
                if (isLeftHandle) {
                    // 노래/음식: 오른쪽 고정, 왼쪽으로만 확장
                    // 컨테이너를 왼쪽으로 이동시켜 오른쪽 고정
                    const deltaWidth = newWidth - startWidth;
                    const newLeft = startElementLeft - deltaWidth;
                    mediaContainer.style.left = newLeft + 'px';
                    mediaContainer.style.right = 'auto';
                    // 요소는 컨테이너 내부에서 오른쪽 정렬
                    element.style.position = 'relative';
                    element.style.left = 'auto';
                    element.style.right = '0';
                } else {
                    // 일기/장소/한마디: 왼쪽 고정, 오른쪽으로만 확장
                    // 컨테이너의 right 값 유지
                    mediaContainer.style.right = startElementRight + 'px';
                    mediaContainer.style.left = 'auto';
                    // 요소는 컨테이너 내부에서 왼쪽 정렬
                    element.style.position = 'relative';
                    element.style.left = '0';
                    element.style.right = 'auto';
                }
            }
        }
    };

    const handleMouseUp = () => {
        if (isResizing) {
            isResizing = false;
            
            // 위치 스타일 정리 - 컨테이너 위치도 저장
            const entry = DataManager.getEntry(currentDate);
            if (entry.media && entry.media[section] && entry.media[section][index]) {
                // 크기 저장
                entry.media[section][index].width = element.offsetWidth + 'px';
                entry.media[section][index].height = element.offsetHeight + 'px';
                
                // 컨테이너 위치 저장
                const mediaContainer = mediaItem.closest('.media-container');
                if (mediaContainer) {
                    if (isLeftHandle) {
                        const leftValue = window.getComputedStyle(mediaContainer).left;
                        entry.media[section][index].containerLeft = leftValue;
                    } else {
                        const rightValue = window.getComputedStyle(mediaContainer).right;
                        entry.media[section][index].containerRight = rightValue;
                    }
                }
                
                DataManager.saveEntry(currentDate, entry);
                if (!window.isLoadingHistory) {
                    DataManager.saveHistory(currentDate, entry);
                }
            }
        }
    };

    resizeHandle.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
}

    // 자동 저장 이벤트 리스너
function setupAutoSave() {
    const sections = ['diary', 'song', 'place', 'food', 'word', 'gratitude'];
    sections.forEach(section => {
        const input = document.getElementById(`${section}-text`);
        if (input) {
            let saveTimeout;
            input.addEventListener('input', () => {
                // 높이 자동 조절
                input.style.height = 'auto';
                input.style.height = input.scrollHeight + 'px';
                
                // 자동 저장 (debounce)
                clearTimeout(saveTimeout);
                saveTimeout = setTimeout(() => {
                    if (!window.isLoadingHistory) {
                        const value = input.value;
                        DataManager.updateSection(currentDate, section, value);
                        const entry = DataManager.getEntry(currentDate);
                        DataManager.saveHistory(currentDate, entry);
                    }
                }, 500);
            });

            // Tab 키 처리
            input.addEventListener('keydown', (e) => {
                if (e.key === 'Tab') {
                    e.preventDefault();
                    const currentIndex = sections.indexOf(section);
                    const nextIndex = (currentIndex + 1) % sections.length;
                    document.getElementById(`${sections[nextIndex]}-text`).focus();
                }
            });
        }
    });
}

// Debounce 함수
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Todo 리스트 렌더링
function renderTodoList() {
    const container = document.getElementById('todo-list');
    container.innerHTML = '';

    const todos = DataManager.getTodos();
    // D-day가 가까운 순으로 정렬 (D-day 값이 작은 순)
    const sortedTodos = [...todos].sort((a, b) => {
        const ddayA = DateUtils.calculateDday(a.date);
        const ddayB = DateUtils.calculateDday(b.date);
        return ddayA - ddayB;
    });
    
    sortedTodos.forEach((todo, index) => {
        const todoDiv = document.createElement('div');
        todoDiv.className = 'todo-item';
        todoDiv.dataset.todoId = todo.id;

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.className = 'todo-checkbox';
        checkbox.addEventListener('change', () => {
            completeTodo(todo.id);
        });

        const contentDiv = document.createElement('div');
        contentDiv.className = 'todo-content';

        const titleDiv = document.createElement('div');
        titleDiv.className = 'todo-title';
        titleDiv.textContent = todo.title;

        const ddayDiv = document.createElement('div');
        ddayDiv.className = 'todo-dday';
        const dday = DateUtils.calculateDday(todo.date);
        ddayDiv.textContent = dday > 0 ? `D-${dday}` : dday === 0 ? 'D-Day' : `D+${Math.abs(dday)}`;

        contentDiv.appendChild(titleDiv);
        contentDiv.appendChild(ddayDiv);

        todoDiv.appendChild(checkbox);
        todoDiv.appendChild(contentDiv);

        // 우클릭 메뉴
        todoDiv.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            showContextMenu(e.clientX, e.clientY, todo.id);
        });

        container.appendChild(todoDiv);
    });
}

// Todo 완료 처리
function completeTodo(todoId) {
    const todos = DataManager.getTodos();
    const todoIndex = todos.findIndex(t => t.id === todoId);
    if (todoIndex !== -1) {
        const todo = todos.splice(todoIndex, 1)[0];
        todo.completedAt = new Date().toISOString();
        DataManager.saveTodos(todos);
        
        const completedTodos = DataManager.getCompletedTodos();
        completedTodos.unshift(todo);
        DataManager.saveCompletedTodos(completedTodos);
        
        renderTodoList();
    }
}

// Todo 추가/수정 모달
let selectedTodoDate = DateUtils.getToday();

function showTodoModal(todoId = null) {
    const modal = document.getElementById('todo-modal');
    const titleInput = document.getElementById('todo-title-input');
    const modalTitle = document.getElementById('todo-modal-title');

    if (todoId) {
        const todos = DataManager.getTodos();
        const todo = todos.find(t => t.id === todoId);
        if (todo) {
            modalTitle.textContent = 'Todo 수정';
            titleInput.value = todo.title;
            selectedTodoDate = todo.date;
            editingTodoId = todoId;
            renderTodoMiniCalendar(todo.date);
        }
    } else {
        modalTitle.textContent = 'Todo 추가';
        titleInput.value = '';
        selectedTodoDate = DateUtils.getToday();
        editingTodoId = null;
        renderTodoMiniCalendar(DateUtils.getToday());
    }

    modal.classList.add('active');
    titleInput.focus();
}

// Todo 모달용 미니 캘린더 렌더링 (main 캘린더 형식)
let todoCalendarYear = new Date().getFullYear();
let todoCalendarMonth = new Date().getMonth();

function renderTodoMiniCalendar(selectedDate) {
    const container = document.getElementById('todo-mini-calendar');
    container.innerHTML = '';
    
    const date = DateUtils.parseDate(selectedDate);
    todoCalendarYear = date.getFullYear();
    todoCalendarMonth = date.getMonth();
    
    const firstDay = new Date(todoCalendarYear, todoCalendarMonth, 1);
    const lastDay = new Date(todoCalendarYear, todoCalendarMonth + 1, 0);
    const daysInMonth = lastDay.getDate();
    const firstDayOfWeek = firstDay.getDay();
    
    // 헤더 (년월 + 네비게이션)
    const header = document.createElement('div');
    header.style.display = 'flex';
    header.style.justifyContent = 'space-between';
    header.style.alignItems = 'center';
    header.style.marginBottom = '10px';
    
    const prevBtn = document.createElement('button');
    prevBtn.textContent = '‹';
    prevBtn.style.background = 'none';
    prevBtn.style.border = 'none';
    prevBtn.style.fontSize = '20px';
    prevBtn.style.cursor = 'pointer';
    prevBtn.onclick = () => {
        const newDate = new Date(todoCalendarYear, todoCalendarMonth - 1, 1);
        todoCalendarYear = newDate.getFullYear();
        todoCalendarMonth = newDate.getMonth();
        renderTodoMiniCalendar(`${todoCalendarYear}.${String(todoCalendarMonth + 1).padStart(2, '0')}.01`);
    };
    
    const monthYear = document.createElement('div');
    monthYear.innerHTML = `<span class="todo-year-editable">${todoCalendarYear}</span>년 <span class="todo-month-editable">${todoCalendarMonth + 1}</span>월`;
    monthYear.style.cursor = 'pointer';
    
    const yearSpan = monthYear.querySelector('.todo-year-editable');
    const monthSpan = monthYear.querySelector('.todo-month-editable');
    
    yearSpan.onclick = (e) => {
        e.stopPropagation();
        yearSpan.contentEditable = 'true';
        yearSpan.focus();
        const selectText = () => {
            const range = document.createRange();
            range.selectNodeContents(yearSpan);
            const selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(range);
        };
        setTimeout(selectText, 0);
    };
    
    yearSpan.onblur = () => {
        const newYear = parseInt(yearSpan.textContent.trim());
        if (!isNaN(newYear) && newYear >= 1900 && newYear <= 2100) {
            todoCalendarYear = newYear;
            renderTodoMiniCalendar(`${todoCalendarYear}.${String(todoCalendarMonth + 1).padStart(2, '0')}.01`);
        } else {
            yearSpan.textContent = todoCalendarYear;
        }
        yearSpan.contentEditable = 'false';
    };
    
    monthSpan.onclick = (e) => {
        e.stopPropagation();
        monthSpan.contentEditable = 'true';
        monthSpan.focus();
        const selectText = () => {
            const range = document.createRange();
            range.selectNodeContents(monthSpan);
            const selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(range);
        };
        setTimeout(selectText, 0);
    };
    
    monthSpan.onblur = () => {
        const newMonth = parseInt(monthSpan.textContent.trim()) - 1;
        if (!isNaN(newMonth) && newMonth >= 0 && newMonth <= 11) {
            todoCalendarMonth = newMonth;
            renderTodoMiniCalendar(`${todoCalendarYear}.${String(todoCalendarMonth + 1).padStart(2, '0')}.01`);
        } else {
            monthSpan.textContent = todoCalendarMonth + 1;
        }
        monthSpan.contentEditable = 'false';
    };
    
    const nextBtn = document.createElement('button');
    nextBtn.textContent = '›';
    nextBtn.style.background = 'none';
    nextBtn.style.border = 'none';
    nextBtn.style.fontSize = '20px';
    nextBtn.style.cursor = 'pointer';
    nextBtn.onclick = () => {
        const newDate = new Date(todoCalendarYear, todoCalendarMonth + 1, 1);
        todoCalendarYear = newDate.getFullYear();
        todoCalendarMonth = newDate.getMonth();
        renderTodoMiniCalendar(`${todoCalendarYear}.${String(todoCalendarMonth + 1).padStart(2, '0')}.01`);
    };
    
    header.appendChild(prevBtn);
    header.appendChild(monthYear);
    header.appendChild(nextBtn);
    container.appendChild(header);
    
    const grid = document.createElement('div');
    grid.style.display = 'grid';
    grid.style.gridTemplateColumns = 'repeat(7, 1fr)';
    grid.style.gap = '2px';
    grid.style.fontSize = '12px';
    
    // 요일 헤더
    const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
    weekdays.forEach(day => {
        const dayHeader = document.createElement('div');
        dayHeader.style.textAlign = 'center';
        dayHeader.style.fontWeight = 'bold';
        dayHeader.style.padding = '5px';
        dayHeader.textContent = day;
        grid.appendChild(dayHeader);
    });
    
    // 빈 칸
    for (let i = 0; i < firstDayOfWeek; i++) {
        const emptyDay = document.createElement('div');
        grid.appendChild(emptyDay);
    }
    
    // 날짜들
    for (let day = 1; day <= daysInMonth; day++) {
        const dayElement = document.createElement('div');
        dayElement.style.textAlign = 'center';
        dayElement.style.padding = '8px';
        dayElement.style.cursor = 'pointer';
        dayElement.style.border = '1px solid #e0e0e0';
        dayElement.textContent = day;
        
        const dateString = `${todoCalendarYear}.${String(todoCalendarMonth + 1).padStart(2, '0')}.${String(day).padStart(2, '0')}`;
        if (dateString === selectedDate) {
            dayElement.style.backgroundColor = '#e3f2fd';
            dayElement.style.fontWeight = 'bold';
        }
        
        dayElement.addEventListener('click', () => {
            selectedTodoDate = dateString;
            renderTodoMiniCalendar(dateString);
        });
        
        dayElement.addEventListener('mouseenter', () => {
            if (dateString !== selectedDate) {
                dayElement.style.backgroundColor = '#f5f5f5';
            }
        });
        dayElement.addEventListener('mouseleave', () => {
            if (dateString !== selectedDate) {
                dayElement.style.backgroundColor = '';
            }
        });
        
        grid.appendChild(dayElement);
    }
    
    container.appendChild(grid);
}

// Todo 저장
function saveTodo() {
    const title = document.getElementById('todo-title-input').value;
    const date = selectedTodoDate;

    if (!title) {
        alert('제목을 입력해주세요.');
        return;
    }

    const todos = DataManager.getTodos();

    if (editingTodoId) {
        const todoIndex = todos.findIndex(t => t.id === editingTodoId);
        if (todoIndex !== -1) {
            todos[todoIndex].title = title;
            todos[todoIndex].date = date;
        }
    } else {
        const newTodo = {
            id: Date.now().toString(),
            title: title,
            date: date,
            createdAt: new Date().toISOString()
        };
        todos.push(newTodo);
    }

    DataManager.saveTodos(todos);
    renderTodoList();
    document.getElementById('todo-modal').classList.remove('active');
}

// Todo 삭제
function deleteTodo(todoId) {
    if (confirm('정말 삭제하시겠습니까?')) {
        const todos = DataManager.getTodos();
        const filtered = todos.filter(t => t.id !== todoId);
        DataManager.saveTodos(filtered);
        renderTodoList();
    }
}

// 컨텍스트 메뉴 표시
function showContextMenu(x, y, todoId) {
    const menu = document.getElementById('context-menu');
    menu.style.left = x + 'px';
    menu.style.top = y + 'px';
    menu.classList.add('active');

    document.getElementById('edit-todo').onclick = () => {
        menu.classList.remove('active');
        showTodoModal(todoId);
    };

    document.getElementById('delete-todo').onclick = () => {
        menu.classList.remove('active');
        deleteTodo(todoId);
    };

    // 메뉴 외부 클릭 시 닫기
    setTimeout(() => {
        document.addEventListener('click', function closeMenu() {
            menu.classList.remove('active');
            document.removeEventListener('click', closeMenu);
        });
    }, 0);
}

// 미디어 우클릭 메뉴
function showMediaContextMenu(x, y, section, index) {
    // 기존 컨텍스트 메뉴 숨기기
    const todoMenu = document.getElementById('context-menu');
    todoMenu.classList.remove('active');
    
    // 미디어 컨텍스트 메뉴 사용
    const menu = document.getElementById('media-context-menu');
    const entry = DataManager.getEntry(currentDate);
    const media = entry.media?.[section]?.[index];
    
    // 이미지인 경우에만 다운로드 메뉴 표시
    const downloadBtn = document.getElementById('download-media');
    if (media && media.type === 'image') {
        downloadBtn.style.display = 'block';
    } else {
        downloadBtn.style.display = 'none';
    }
    
    menu.style.left = x + 'px';
    menu.style.top = y + 'px';
    menu.classList.add('active');

    // 다운로드 버튼 이벤트 설정 (이미지인 경우만)
    downloadBtn.onclick = () => {
        menu.classList.remove('active');
        if (media && media.type === 'image') {
            downloadImage(media.originalUrl || media.url);
        }
    };

    // 삭제 버튼 이벤트 설정
    const deleteBtn = document.getElementById('delete-media');
    deleteBtn.onclick = () => {
        menu.classList.remove('active');
        if (!window.isLoadingHistory) {
            DataManager.removeMedia(currentDate, section, index);
            renderMedia(section, DataManager.getEntry(currentDate).media?.[section] || []);
            const entry = DataManager.getEntry(currentDate);
            DataManager.saveHistory(currentDate, entry);
        }
    };

    // 메뉴 외부 클릭 시 닫기
    setTimeout(() => {
        const closeMenu = () => {
            menu.classList.remove('active');
            document.removeEventListener('click', closeMenu);
        };
        document.addEventListener('click', closeMenu);
    }, 0);
}

// 이미지 확대 모달
function showImageModal(imageUrl) {
    const modal = document.getElementById('image-modal');
    const modalImage = document.getElementById('modal-image');
    modalImage.src = imageUrl;
    modal.classList.add('active');
}

// 이미지 다운로드
function downloadImage(imageUrl) {
    // 이미지 URL에서 파일명 추출
    const fileName = imageUrl.split('/').pop().split('?')[0] || 'image.jpg';
    
    // 이미지 다운로드
    fetch(imageUrl)
        .then(response => response.blob())
        .then(blob => {
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
        })
        .catch(error => {
            console.error('이미지 다운로드 실패:', error);
            // 실패 시 직접 링크로 다운로드 시도
            const a = document.createElement('a');
            a.href = imageUrl;
            a.download = fileName;
            a.target = '_blank';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        });
}

// 완료된 Todo 모달
function showCompletedModal() {
    const modal = document.getElementById('completed-modal');
    const container = document.getElementById('completed-list');
    container.innerHTML = '';

    const completedTodos = DataManager.getCompletedTodos();
    const searchInput = document.getElementById('completed-search');
    let filteredTodos = completedTodos;

    function renderCompleted() {
        container.innerHTML = '';
        filteredTodos.forEach(todo => {
            const itemDiv = document.createElement('div');
            itemDiv.className = 'completed-item';
            itemDiv.dataset.todoId = todo.id;
            itemDiv.innerHTML = `
                <div><strong>${todo.title}</strong></div>
                <div style="font-size: 12px; color: #666; margin-top: 5px;">
                    목표일: ${todo.date} | 완료일: ${new Date(todo.completedAt).toLocaleDateString('ko-KR')}
                </div>
            `;
            
            // 우클릭 메뉴
            itemDiv.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                showCompletedTodoContextMenu(e.clientX, e.clientY, todo.id);
            });
            
            container.appendChild(itemDiv);
        });
    }

    searchInput.addEventListener('input', () => {
        const query = searchInput.value.toLowerCase();
        filteredTodos = completedTodos.filter(todo => 
            todo.title.toLowerCase().includes(query) || todo.date.includes(query)
        );
        renderCompleted();
    });

    renderCompleted();
    modal.classList.add('active');
}

// 완료된 투두 컨텍스트 메뉴 표시
function showCompletedTodoContextMenu(x, y, todoId) {
    const menu = document.getElementById('completed-todo-context-menu');
    menu.style.left = x + 'px';
    menu.style.top = y + 'px';
    menu.classList.add('active');

    document.getElementById('restore-todo').onclick = () => {
        menu.classList.remove('active');
        restoreCompletedTodo(todoId);
    };

    document.getElementById('delete-completed-todo').onclick = () => {
        menu.classList.remove('active');
        deleteCompletedTodo(todoId);
    };
    
    // 메뉴 외부 클릭 시 닫기
    setTimeout(() => {
        const closeMenu = (e) => {
            if (!menu.contains(e.target)) {
                menu.classList.remove('active');
                document.removeEventListener('click', closeMenu);
            }
        };
        document.addEventListener('click', closeMenu);
    }, 0);
}

// 완료된 투두 복원
function restoreCompletedTodo(todoId) {
    const completedTodos = DataManager.getCompletedTodos();
    const todoIndex = completedTodos.findIndex(t => t.id === todoId);
    
    if (todoIndex !== -1) {
        const todo = completedTodos.splice(todoIndex, 1)[0];
        delete todo.completedAt; // completedAt 속성 제거
        
        DataManager.saveCompletedTodos(completedTodos);
        
        const todos = DataManager.getTodos();
        todos.push(todo);
        DataManager.saveTodos(todos);
        
        // 모달 다시 렌더링
        showCompletedModal();
        // 투두 리스트도 업데이트
        renderTodoList();
    }
}

// 완료된 투두 영구 삭제
function deleteCompletedTodo(todoId) {
    if (confirm('정말로 이 투두를 영구히 삭제하시겠습니까?')) {
        const completedTodos = DataManager.getCompletedTodos();
        const filteredTodos = completedTodos.filter(t => t.id !== todoId);
        DataManager.saveCompletedTodos(filteredTodos);
        
        // 모달 다시 렌더링
        showCompletedModal();
    }
}

// 검색 기능
function setupSearch() {
    const searchInput = document.getElementById('main-search');
    const resultsContainer = document.getElementById('search-results');

    searchInput.addEventListener('input', () => {
        const query = searchInput.value.trim().toLowerCase();
        if (query.length === 0) {
            resultsContainer.classList.remove('active');
            return;
        }

        const data = DataManager.loadData();
        const results = [];

        Object.keys(data.entries).forEach(date => {
            const entry = data.entries[date];
            let found = false;
            let matchedText = '';

            if (entry.diary && entry.diary.toLowerCase().includes(query)) {
                found = true;
                matchedText = entry.diary.substring(0, 100);
            }
            if (entry.song && entry.song.toLowerCase().includes(query)) {
                found = true;
                matchedText = entry.song.substring(0, 100);
            }
            if (entry.place && entry.place.toLowerCase().includes(query)) {
                found = true;
                matchedText = entry.place.substring(0, 100);
            }
            if (entry.food && entry.food.toLowerCase().includes(query)) {
                found = true;
                matchedText = entry.food.substring(0, 100);
            }
            if (entry.word && entry.word.toLowerCase().includes(query)) {
                found = true;
                matchedText = entry.word.substring(0, 100);
            }
            if (entry.gratitude) {
                entry.gratitude.forEach(item => {
                    if (item.toLowerCase().includes(query)) {
                        found = true;
                        matchedText = item.substring(0, 100);
                    }
                });
            }

            if (found) {
                results.push({ date, text: matchedText });
            }
        });

        resultsContainer.innerHTML = '';
        if (results.length > 0) {
            results.forEach(result => {
                const item = document.createElement('div');
                item.className = 'search-result-item';
                item.innerHTML = `
                    <div style="font-weight: bold; margin-bottom: 5px;">${result.date}</div>
                    <div style="font-size: 12px; color: #666;">${result.text}...</div>
                `;
                item.addEventListener('click', () => {
                    showDiaryScreen(result.date);
                    searchInput.value = '';
                    resultsContainer.classList.remove('active');
                });
                resultsContainer.appendChild(item);
            });
            resultsContainer.classList.add('active');
        } else {
            resultsContainer.classList.remove('active');
        }
    });

    // 검색바 외부 클릭 시 결과 닫기
    document.addEventListener('click', (e) => {
        if (!searchInput.contains(e.target) && !resultsContainer.contains(e.target)) {
            resultsContainer.classList.remove('active');
        }
    });
}

// 섹션별 모아보기
function setupSectionView() {
    const menuItems = document.querySelectorAll('.menu-item');
    menuItems.forEach(item => {
        item.addEventListener('click', () => {
            const section = item.dataset.section;
            showSectionScreen(section);
        });
    });
}

function showSectionScreen(section) {
    currentSection = section;
    showScreen('section-screen');
    
    // 메뉴 활성화 상태 업데이트
    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.remove('active');
        if (item.dataset.section === section) {
            item.classList.add('active');
        }
    });
    
    const sectionTitles = {
        diary: '일기',
        song: '노래',
        place: '장소',
        food: '음식',
        word: '한마디',
        gratitude: '감사'
    };
    
    document.getElementById('section-title').textContent = sectionTitles[section];
    renderSectionList(section);
}

function renderSectionList(section) {
    const container = document.getElementById('section-list');
    container.innerHTML = '';

    const data = DataManager.loadData();
    const searchInput = document.getElementById('section-search');
    let filteredEntries = [];

    Object.keys(data.entries).forEach(date => {
        const entry = data.entries[date];
        let content = '';
        let hasMedia = false;
        let mediaUrl = '';

        if (section === 'gratitude') {
            // 감사한 일: 배열이면 join, 문자열이면 그대로 사용
            let gratitudeContent = '';
            if (entry.gratitude) {
                if (Array.isArray(entry.gratitude)) {
                    gratitudeContent = entry.gratitude.filter(item => item && item.trim()).join(', ');
                } else {
                    gratitudeContent = entry.gratitude;
                }
            }
            if (gratitudeContent) {
                filteredEntries.push({ date, content: gratitudeContent, media: null });
            }
        } else {
            content = entry[section] || '';
            if (content || (entry.media && entry.media[section] && entry.media[section].length > 0)) {
                if (entry.media && entry.media[section] && entry.media[section].length > 0) {
                    hasMedia = true;
                    const firstMedia = entry.media[section][0];
                    if (firstMedia.type === 'image') {
                        mediaUrl = firstMedia.url || firstMedia.originalUrl;
                    } else if (firstMedia.type === 'spotify') {
                        // Spotify 썸네일: 저장된 thumbnailUrl 사용 또는 oEmbed API로 가져오기
                        if (firstMedia.thumbnailUrl) {
                            mediaUrl = firstMedia.thumbnailUrl;
                        } else {
                            // oEmbed API로 썸네일 가져오기 (비동기)
                            getSpotifyThumbnail(firstMedia.url).then(thumbnail => {
                                if (thumbnail) {
                                    // 썸네일 URL 저장
                                    if (entry.media && entry.media[section] && entry.media[section][0]) {
                                        entry.media[section][0].thumbnailUrl = thumbnail;
                                        DataManager.saveData();
                                    }
                                    // 이미지 업데이트
                                    const itemDiv = container.querySelector(`[data-date="${date}"]`);
                                    if (itemDiv) {
                                        const img = itemDiv.querySelector('.section-thumbnail');
                                        if (img) {
                                            img.src = thumbnail;
                                        }
                                    }
                                }
                            });
                            // 임시로 Spotify 로고 사용
                            mediaUrl = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHBhdGggZD0iTTEyIDBDNS4zNzMgMCAwIDUuMzczIDAgMTJjMCA2LjYyNyA1LjM3MyAxMiAxMiAxMmM2LjYyNyAwIDEyLTUuMzczIDEyLTEyQzI0IDUuMzczIDE4LjYyNyAwIDEyIDBaIiBmaWxsPSIjMUVEQjU2Ii8+CjxwYXRoIGQ9Ik0xNi44MTggMTAuOTI5VjE3LjA3MUMxNi44MTggMTcuNDYyIDE2LjY3IDE3LjgyNyAxNi40MjMgMTguMDg0QzE2LjE3NiAxOC4zNDEgMTUuODExIDE4LjQ4OSAxNS40MiAxOC40ODlDMTUuMDI5IDE4LjQ4OSAxNC42NjQgMTguMzQxIDE0LjQxNyAxOC4wODRDMTQuMTcgMTcuODI3IDE0LjAxMiAxNy40NjIgMTQuMDEyIDE3LjA3MVYxMC45MjlDMTQuMDEyIDEwLjUzOCAxNC4xNyAxMC4xNzMgMTQuNDE3IDkuOTE2QzE0LjY2NCA5LjY1OSAxNS4wMjkgOS41MTEgMTUuNDIgOS41MTFDMTUuODExIDkuNTExIDE2LjE3NiA5LjY1OSAxNi40MjMgOS45MTZDMTYuNjcgMTAuMTczIDE2LjgxOCAxMC41MzggMTYuODE4IDEwLjkyOVoiIGZpbGw9IndoaXRlIi8+CjxwYXRoIGQ9Ik0xMC4wMTIgMTAuOTI5VjE3LjA3MUMxMC4wMTIgMTcuNDYyIDkuODQ0IDE3LjgyNyA5LjU5NyAxOC4wODRDOS4zNSAxOC4zNDEgOC45ODUgMTguNDg5IDguNTk0IDE4LjQ4OUM4LjIwMyAxOC40ODkgNy44MzggMTguMzQxIDcuNTkxIDE4LjA4NEM3LjM0NCAxNy44MjcgNy4xODYgMTcuNDYyIDcuMTg2IDE3LjA3MVYxMC45MjlDNy4xODYgMTAuNTM4IDcuMzQ0IDEwLjE3MyA3LjU5MSA5LjkxNkM3LjgzOCA5LjY1OSA4LjIwMyA5LjUxMSA4LjU5NCA5LjUxMUM4Ljk4NSA5LjUxMSA5LjM1IDkuNjU5IDkuNTk3IDkuOTE2QzkuODQ0IDEwLjE3MyAxMC4wMTIgMTAuNTM4IDEwLjAxMiAxMC45MjlaIiBmaWxsPSJ3aGl0ZSIvPgo8L3N2Zz4K';
                        }
                    }
                }
                filteredEntries.push({ date, content, media: mediaUrl });
            }
        }
    });

    // 날짜순 정렬 (최신순)
    filteredEntries.sort((a, b) => {
        const dateA = DateUtils.parseDate(a.date);
        const dateB = DateUtils.parseDate(b.date);
        return dateB - dateA;
    });

    function render() {
        container.innerHTML = '';
        filteredEntries.forEach(item => {
            const itemDiv = document.createElement('div');
            itemDiv.className = 'section-item';
            itemDiv.addEventListener('click', () => {
                showDiaryScreen(item.date);
            });

            // data-date 속성 추가 (비동기 썸네일 업데이트용)
            itemDiv.setAttribute('data-date', item.date);
            
            if (item.media) {
                const img = document.createElement('img');
                img.className = 'section-thumbnail';
                img.src = item.media;
                img.alt = '';
                img.onerror = function() {
                    // 이미지 로드 실패 시 Spotify 로고 표시
                    this.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHBhdGggZD0iTTEyIDBDNS4zNzMgMCAwIDUuMzczIDAgMTJjMCA2LjYyNyA1LjM3MyAxMiAxMiAxMmM2LjYyNyAwIDEyLTUuMzczIDEyLTEyQzI0IDUuMzczIDE4LjYyNyAwIDEyIDBaIiBmaWxsPSIjMUVEQjU2Ii8+CjxwYXRoIGQ9Ik0xNi44MTggMTAuOTI5VjE3LjA3MUMxNi44MTggMTcuNDYyIDE2LjY3IDE3LjgyNyAxNi40MjMgMTguMDg0QzE2LjE3NiAxOC4zNDEgMTUuODExIDE4LjQ4OSAxNS40MiAxOC40ODlDMTUuMDI5IDE4LjQ4OSAxNC42NjQgMTguMzQxIDE0LjQxNyAxOC4wODRDMTQuMTcgMTcuODI3IDE0LjAxMiAxNy40NjIgMTQuMDEyIDE3LjA3MVYxMC45MjlDMTQuMDEyIDEwLjUzOCAxNC4xNyAxMC4xNzMgMTQuNDE3IDkuOTE2QzE0LjY2NCA5LjY1OSAxNS4wMjkgOS41MTEgMTUuNDIgOS41MTFDMTUuODExIDkuNTExIDE2LjE3NiA5LjY1OSAxNi40MjMgOS45MTZDMTYuNjcgMTAuMTczIDE2LjgxOCAxMC41MzggMTYuODE4IDEwLjkyOVoiIGZpbGw9IndoaXRlIi8+CjxwYXRoIGQ9Ik0xMC4wMTIgMTAuOTI5VjE3LjA3MUMxMC4wMTIgMTcuNDYyIDkuODQ0IDE3LjgyNyA5LjU5NyAxOC4wODRDOS4zNSAxOC4zNDEgOC45ODUgMTguNDg5IDguNTk0IDE4LjQ4OUM4LjIwMyAxOC40ODkgNy44MzggMTguMzQxIDcuNTkxIDE4LjA4NEM3LjM0NCAxNy44MjcgNy4xODYgMTcuNDYyIDcuMTg2IDE3LjA3MVYxMC45MjlDNy4xODYgMTAuNTM4IDcuMzQ0IDEwLjE3MyA3LjU5MSA5LjkxNkM3LjgzOCA5LjY1OSA4LjIwMyA5LjUxMSA4LjU5NCA5LjUxMUM4Ljk4NSA5LjUxMSA5LjM1IDkuNjU5IDkuNTk3IDkuOTE2QzkuODQ0IDEwLjE3MyAxMC4wMTIgMTAuNTM4IDEwLjAxMiAxMC45MjlaIiBmaWxsPSJ3aGl0ZSIvPgo8L3N2Zz4K';
                };
                itemDiv.appendChild(img);
            }

            const contentDiv = document.createElement('div');
            contentDiv.className = 'section-content';
            const dateDiv = document.createElement('div');
            dateDiv.className = 'section-date';
            dateDiv.textContent = item.date;
            const textDiv = document.createElement('div');
            textDiv.className = 'section-text';
            textDiv.textContent = item.content || '(내용 없음)';
            contentDiv.appendChild(dateDiv);
            contentDiv.appendChild(textDiv);
            itemDiv.appendChild(contentDiv);

            container.appendChild(itemDiv);
        });
    }

    searchInput.addEventListener('input', () => {
        const query = searchInput.value.toLowerCase();
        filteredEntries = filteredEntries.filter(item => 
            item.content.toLowerCase().includes(query) || item.date.includes(query)
        );
        render();
    });

    render();
}

// Spotify 썸네일 가져오기 (oEmbed API 사용)
async function getSpotifyThumbnail(spotifyUrl) {
    try {
        const oembedUrl = `https://embed.spotify.com/oembed?url=${encodeURIComponent(spotifyUrl)}`;
        const response = await fetch(oembedUrl);
        const data = await response.json();
        return data.thumbnail_url || null;
    } catch (error) {
        console.error('Spotify 썸네일 가져오기 실패:', error);
        return null;
    }
}

// Spotify 정보 가져오기 (제목, 아티스트 등)
async function getSpotifyInfo(spotifyUrl) {
    try {
        const oembedUrl = `https://embed.spotify.com/oembed?url=${encodeURIComponent(spotifyUrl)}`;
        const response = await fetch(oembedUrl);
        const data = await response.json();
        console.log('Spotify oEmbed 응답 전체:', JSON.stringify(data, null, 2));
        
        // Spotify oEmbed 응답 형식 확인
        let title = data.title || null;
        let artist = data.author_name || data.author || null;
        
        // html 필드에서 iframe의 title 속성 파싱 시도
        // title 속성 형식: "Spotify Embed: [Artist] - [Title]" 또는 "Spotify Embed: [Title]"
        if (data.html && !artist) {
            const titleMatch = data.html.match(/title="Spotify Embed:\s*(.+?)"/);
            if (titleMatch) {
                const embedTitle = titleMatch[1];
                // "Artist - Title" 형식인지 확인
                const artistTitleMatch = embedTitle.match(/^(.+?)\s*-\s*(.+)$/);
                if (artistTitleMatch) {
                    artist = artistTitleMatch[1].trim();
                    title = artistTitleMatch[2].trim();
                } else {
                    // "Title" 형식만 있는 경우
                    title = embedTitle.trim();
                }
            }
        }
        
        // title 필드가 "Artist - Title" 형식일 수 있으므로 파싱 시도
        if (title && !artist) {
            const match = title.match(/^(.+?)\s*-\s*(.+)$/);
            if (match) {
                artist = match[1].trim();
                title = match[2].trim();
            }
        }
        
        // title이 "Title" 형식이고 artist가 없을 경우, title 전체를 사용
        if (title && !artist) {
            // title이 "Artist: Title" 형식일 수도 있음
            const colonMatch = title.match(/^(.+?):\s*(.+)$/);
            if (colonMatch) {
                artist = colonMatch[1].trim();
                title = colonMatch[2].trim();
            }
        }
        
        const result = {
            title: title,
            artist: artist,
            thumbnail: data.thumbnail_url || null
        };
        
        console.log('파싱 전 - title:', data.title, 'author_name:', data.author_name);
        console.log('최종 결과:', result);
        return result;
    } catch (error) {
        console.error('Spotify 정보 가져오기 실패:', error);
        return { title: null, artist: null, thumbnail: null };
    }
}

// 이미지 압축 함수
function compressImage(file, maxWidth = 800, maxHeight = 600, quality = 0.8) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let width = img.width;
                let height = img.height;

                // 비율 유지하면서 크기 조정
                if (width > height) {
                    if (width > maxWidth) {
                        height = (height * maxWidth) / width;
                        width = maxWidth;
                    }
                } else {
                    if (height > maxHeight) {
                        width = (width * maxHeight) / height;
                        height = maxHeight;
                    }
                }

                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);

                canvas.toBlob((blob) => {
                    const reader = new FileReader();
                    reader.onload = () => resolve(reader.result);
                    reader.readAsDataURL(blob);
                }, 'image/jpeg', quality);
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    });
}

// URL에서 이미지 로드 및 압축
async function loadAndCompressImage(url) {
    try {
        const response = await fetch(url);
        const blob = await response.blob();
        const file = new File([blob], 'image.jpg', { type: blob.type });
        return await compressImage(file);
    } catch (error) {
        console.error('이미지 로드 실패:', error);
        return url; // 실패 시 원본 URL 반환
    }
}

// 미디어 추가 모달
function showMediaModal(section) {
    currentMediaSection = section;
    currentMediaDate = currentDate;
    const modal = document.getElementById('media-modal');
    const urlInput = document.getElementById('media-url-input');
    const spotifyResults = document.getElementById('spotify-results');
    const kakaoMapResults = document.getElementById('kakao-map-results');
    const spotifySection = document.getElementById('spotify-search-section');
    const kakaoMapSection = document.getElementById('kakao-map-search-section');
    const urlDivider = document.getElementById('url-divider');
    
    // 입력 필드 초기화
    urlInput.value = '';
    if (spotifyResults) {
        spotifyResults.innerHTML = '';
        spotifyResults.style.display = 'none';
    }
    if (kakaoMapResults) {
        kakaoMapResults.innerHTML = '';
        kakaoMapResults.style.display = 'none';
    }
    
    // 섹션별 UI 표시/숨김
    if (section === 'song') {
        // 노래 섹션: Spotify 검색 표시
        if (spotifySection) spotifySection.style.display = 'block';
        if (kakaoMapSection) kakaoMapSection.style.display = 'none';
        if (urlDivider) urlDivider.style.display = 'block';
        urlInput.placeholder = '이미지 URL 또는 스포티파이 링크';
    } else if (section === 'place') {
        // 장소 섹션: 카카오맵 검색 표시
        if (spotifySection) spotifySection.style.display = 'none';
        if (kakaoMapSection) kakaoMapSection.style.display = 'block';
        if (urlDivider) urlDivider.style.display = 'block';
        urlInput.placeholder = '이미지 URL 또는 카카오맵 링크';
    } else {
        // 다른 섹션: 검색 기능 숨김
        if (spotifySection) spotifySection.style.display = 'none';
        if (kakaoMapSection) kakaoMapSection.style.display = 'none';
        if (urlDivider) urlDivider.style.display = 'block';
        urlInput.placeholder = '이미지 URL';
    }
    
    modal.classList.add('active');
    urlInput.focus();
}

// Spotify Access Token 가져오기 (Client Credentials Flow)
async function getSpotifyAccessToken() {
    // localStorage에서 저장된 토큰 확인
    const cachedToken = localStorage.getItem('spotify_access_token');
    const tokenExpiry = localStorage.getItem('spotify_token_expiry');
    
    // 토큰이 있고 아직 유효하면 반환
    if (cachedToken && tokenExpiry && Date.now() < parseInt(tokenExpiry)) {
        return cachedToken;
    }
    
    // Client ID와 Client Secret 가져오기
    let clientId = localStorage.getItem('spotify_client_id');
    let clientSecret = localStorage.getItem('spotify_client_secret');
    
    if (!clientId || !clientSecret) {
        const message = `Spotify 검색을 사용하려면 Spotify Developer 앱이 필요합니다.

📋 앱 생성 방법:
1. https://developer.spotify.com/dashboard 접속
2. Spotify 계정으로 로그인
3. "Create an App" 클릭
4. 앱 이름과 설명 입력 후 생성
5. 생성된 앱에서 "Client ID"와 "Client Secret" 확인

Client ID를 입력해주세요:`;
        
        clientId = prompt(message);
        if (!clientId) {
            return null;
        }
        clientSecret = prompt('Client Secret을 입력해주세요:');
        if (!clientSecret) {
            return null;
        }
        localStorage.setItem('spotify_client_id', clientId);
        localStorage.setItem('spotify_client_secret', clientSecret);
    }
    
    try {
        // Client Credentials Flow로 Access Token 받기
        const response = await fetch('https://accounts.spotify.com/api/token', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'Authorization': 'Basic ' + btoa(clientId + ':' + clientSecret)
            },
            body: 'grant_type=client_credentials'
        });
        
        const data = await response.json();
        
        if (data.error) {
            localStorage.removeItem('spotify_client_id');
            localStorage.removeItem('spotify_client_secret');
            throw new Error(data.error_description || data.error);
        }
        
        // 토큰 저장 (1시간 유효)
        const expiryTime = Date.now() + (data.expires_in * 1000) - 60000; // 1분 여유
        localStorage.setItem('spotify_access_token', data.access_token);
        localStorage.setItem('spotify_token_expiry', expiryTime.toString());
        
        return data.access_token;
    } catch (error) {
        console.error('Spotify Access Token 가져오기 실패:', error);
        return null;
    }
}

// Spotify 검색
async function searchSpotify(query) {
    if (!query || query.trim() === '') {
        alert('검색어를 입력해주세요.');
        return;
    }
    
    const resultsContainer = document.getElementById('spotify-results');
    resultsContainer.innerHTML = '<div style="padding: 20px; text-align: center;">검색 중...</div>';
    resultsContainer.style.display = 'block';
    
    try {
        // Access Token 가져오기
        const accessToken = await getSpotifyAccessToken();
        if (!accessToken) {
            resultsContainer.innerHTML = `
                <div style="padding: 20px; text-align: center;">
                    <p style="margin-bottom: 10px;">인증에 실패했습니다.</p>
                    <p style="font-size: 12px; color: #666;">
                        Spotify 링크를 직접 입력해주세요.<br>
                        예: https://open.spotify.com/track/TRACK_ID
                    </p>
                </div>
            `;
            return;
        }
        
        // Spotify Search API 호출
        const searchUrl = `https://api.spotify.com/v1/search?q=${encodeURIComponent(query)}&type=track,album,playlist&limit=10`;
        const response = await fetch(searchUrl, {
            headers: {
                'Authorization': 'Bearer ' + accessToken
            }
        });
        
        const data = await response.json();
        
        if (data.error) {
            throw new Error(data.error.message);
        }
        
        // 결과 표시
        const allResults = [];
        if (data.tracks && data.tracks.items) {
            data.tracks.items.forEach(item => {
                allResults.push({
                    type: 'track',
                    id: item.id,
                    name: item.name,
                    artist: item.artists.map(a => a.name).join(', '),
                    image: item.album.images[0]?.url,
                    url: item.external_urls.spotify
                });
            });
        }
        if (data.albums && data.albums.items) {
            data.albums.items.forEach(item => {
                allResults.push({
                    type: 'album',
                    id: item.id,
                    name: item.name,
                    artist: item.artists.map(a => a.name).join(', '),
                    image: item.images[0]?.url,
                    url: item.external_urls.spotify
                });
            });
        }
        if (data.playlists && data.playlists.items) {
            data.playlists.items.forEach(item => {
                allResults.push({
                    type: 'playlist',
                    id: item.id,
                    name: item.name,
                    artist: item.owner.display_name || 'Spotify',
                    image: item.images[0]?.url,
                    url: item.external_urls.spotify
                });
            });
        }
        
        if (allResults.length > 0) {
            resultsContainer.innerHTML = '';
            allResults.forEach(item => {
                const resultDiv = document.createElement('div');
                resultDiv.style.cssText = 'display: flex; gap: 10px; padding: 10px; border-bottom: 1px solid #eee; cursor: pointer; align-items: center; transition: background-color 0.2s;';
                resultDiv.innerHTML = `
                    ${item.image ? `<img src="${item.image}" style="width: 60px; height: 60px; object-fit: cover; border-radius: 4px; flex-shrink: 0;">` : '<div style="width: 60px; height: 60px; background: #1db954; border-radius: 4px; flex-shrink: 0;"></div>'}
                    <div style="flex: 1; min-width: 0;">
                        <div style="font-weight: bold; margin-bottom: 5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${item.name}</div>
                        <div style="font-size: 12px; color: #666;">${item.artist} • ${item.type === 'track' ? '트랙' : item.type === 'album' ? '앨범' : '플레이리스트'}</div>
                    </div>
                `;
                resultDiv.addEventListener('mouseenter', () => {
                    resultDiv.style.backgroundColor = '#f5f5f5';
                });
                resultDiv.addEventListener('mouseleave', () => {
                    resultDiv.style.backgroundColor = 'transparent';
                });
                resultDiv.addEventListener('click', () => {
                    // 선택한 항목 추가 (아티스트와 제목 정보도 함께 전달)
                    selectSpotifyItem(item.url, item.artist, item.name);
                });
                resultsContainer.appendChild(resultDiv);
            });
        } else {
            resultsContainer.innerHTML = '<div style="padding: 20px; text-align: center;">검색 결과가 없습니다.</div>';
        }
    } catch (error) {
        console.error('Spotify 검색 실패:', error);
        resultsContainer.innerHTML = `
            <div style="padding: 20px; text-align: center; color: #ff4444;">
                <p>검색 실패</p>
                <p style="font-size: 12px; margin-top: 10px;">${error.message}</p>
            </div>
        `;
    }
}

// Spotify 항목 선택 (검색 결과에서 선택한 경우 아티스트 정보도 함께 저장)
let selectedSpotifyInfo = null; // 전역 변수로 선택한 Spotify 정보 저장
let selectedKakaoMapInfo = null; // 전역 변수로 선택한 카카오맵 정보 저장

function selectSpotifyItem(url, artist = null, title = null) {
    const urlInput = document.getElementById('media-url-input');
    urlInput.value = url;
    
    // 선택한 Spotify 정보 저장 (아티스트 정보가 있는 경우)
    if (artist && title) {
        selectedSpotifyInfo = { url: url, artist: artist, title: title };
    } else {
        selectedSpotifyInfo = null;
    }
    
    document.getElementById('spotify-results').style.display = 'none';
    urlInput.focus();
}

// 카카오맵 검색 함수
async function searchKakaoMap(query) {
    const resultsContainer = document.getElementById('kakao-map-results');
    resultsContainer.innerHTML = '<div style="padding: 20px; text-align: center;">검색 중...</div>';
    resultsContainer.style.display = 'block';
    
    try {
        // 카카오맵 REST API 키 확인
        let apiKey = localStorage.getItem('kakao_map_api_key');
        
        if (!apiKey) {
            apiKey = prompt('카카오맵 REST API 키를 입력해주세요.\n\n📋 API 키 발급 방법:\n1. https://developers.kakao.com/ 접속\n2. 내 애플리케이션 > 애플리케이션 추가하기\n3. 앱 설정 > 플랫폼 > Web 플랫폼 등록\n4. 앱 키 > REST API 키 복사\n\nAPI 키를 입력하지 않으면 검색 기능을 사용할 수 없습니다.');
            
            if (!apiKey) {
                resultsContainer.innerHTML = `
                    <div style="padding: 20px; text-align: center;">
                        <p style="margin-bottom: 10px;">API 키가 필요합니다.</p>
                        <p style="font-size: 12px; color: #666;">
                            카카오맵 링크를 직접 입력해주세요.<br>
                            예: https://map.kakao.com/link/map/장소명,위도,경도
                        </p>
                    </div>
                `;
                return;
            }
            
            localStorage.setItem('kakao_map_api_key', apiKey);
        }
        
        // 카카오맵 장소 검색 API 호출
        const searchUrl = `https://dapi.kakao.com/v2/local/search/keyword.json?query=${encodeURIComponent(query)}&size=10`;
        const response = await fetch(searchUrl, {
            headers: {
                'Authorization': `KakaoAK ${apiKey}`
            }
        });
        
        const data = await response.json();
        
        if (data.error) {
            throw new Error(data.error.message);
        }
        
        // 결과 표시
        if (data.documents && data.documents.length > 0) {
            resultsContainer.innerHTML = '';
            data.documents.forEach(item => {
                const resultDiv = document.createElement('div');
                resultDiv.style.cssText = 'display: flex; gap: 10px; padding: 10px; border-bottom: 1px solid #eee; cursor: pointer; align-items: center; transition: background-color 0.2s;';
                resultDiv.innerHTML = `
                    <div style="width: 60px; height: 60px; background: #FEE500; border-radius: 4px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; color: #000; font-weight: bold;">지도</div>
                    <div style="flex: 1; min-width: 0;">
                        <div style="font-weight: bold; margin-bottom: 5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${item.place_name}</div>
                        <div style="font-size: 12px; color: #666;">${item.address_name || item.road_address_name || ''}</div>
                    </div>
                `;
                resultDiv.addEventListener('mouseenter', () => {
                    resultDiv.style.backgroundColor = '#f5f5f5';
                });
                resultDiv.addEventListener('mouseleave', () => {
                    resultDiv.style.backgroundColor = 'transparent';
                });
                resultDiv.addEventListener('click', () => {
                    // 카카오맵 임베드 URL 생성
                    const mapUrl = `https://map.kakao.com/link/map/${encodeURIComponent(item.place_name)},${item.y},${item.x}`;
                    selectKakaoMapItem(mapUrl, item.place_name, item.y, item.x);
                });
                resultsContainer.appendChild(resultDiv);
            });
        } else {
            resultsContainer.innerHTML = '<div style="padding: 20px; text-align: center;">검색 결과가 없습니다.</div>';
        }
    } catch (error) {
        console.error('카카오맵 검색 실패:', error);
        resultsContainer.innerHTML = `
            <div style="padding: 20px; text-align: center; color: #ff4444;">
                <p>검색 실패</p>
                <p style="font-size: 12px; margin-top: 10px;">${error.message}</p>
            </div>
        `;
    }
}

function selectKakaoMapItem(url, placeName, lat, lng) {
    const urlInput = document.getElementById('media-url-input');
    urlInput.value = url;
    
    // 선택한 카카오맵 정보 저장
    selectedKakaoMapInfo = { url: url, placeName: placeName, lat: lat, lng: lng };
    
    document.getElementById('kakao-map-results').style.display = 'none';
    urlInput.focus();
}

async function saveMedia() {
    const fileInput = document.getElementById('media-file-input');
    const urlInput = document.getElementById('media-url-input');
    let mediaItem;

    // 파일이 선택된 경우 (다중 선택 지원)
    if (fileInput.files && fileInput.files.length > 0) {
        const files = Array.from(fileInput.files);
        const imageFiles = files.filter(file => file.type.startsWith('image/'));
        
        if (imageFiles.length === 0) {
            alert('이미지 파일만 업로드 가능합니다.');
            return;
        }
        
        // 모든 이미지 처리
        for (const file of imageFiles) {
            try {
                const compressedUrl = await compressImage(file);
                const mediaItem = {
                    type: 'image',
                    url: compressedUrl,
                    width: '200px',
                    height: 'auto'
                };
                DataManager.addMedia(currentMediaDate, currentMediaSection, mediaItem);
            } catch (error) {
                console.error('이미지 처리 실패:', error);
            }
        }
        
        renderMedia(currentMediaSection, DataManager.getEntry(currentMediaDate).media[currentMediaSection]);
        const entry = DataManager.getEntry(currentMediaDate);
        DataManager.saveHistory(currentMediaDate, entry);
        
        // 입력 필드 초기화
        fileInput.value = '';
        urlInput.value = '';
        document.getElementById('media-modal').classList.remove('active');
        return;
    } else {
        // URL 입력된 경우
        const url = urlInput.value.trim();
        if (!url) {
            alert('파일을 선택하거나 URL을 입력해주세요.');
            return;
        }

        // 섹션별 처리 분기
        // 노래 섹션: Spotify만 허용
        if (currentMediaSection === 'song') {
            const spotifyRegex = /open\.spotify\.com\/(track|album|playlist|episode)\/([a-zA-Z0-9]+)/;
            const match = url.match(spotifyRegex);
            
            if (!match) {
                alert('노래 섹션에는 Spotify 링크만 추가할 수 있습니다.');
                return;
            }
            
            // Spotify 처리
            if (match) {
            const spotifyType = match[1]; // track, album, playlist, episode
            const spotifyId = match[2];
            
            const embedUrl = `https://open.spotify.com/embed/${spotifyType}/${spotifyId}?utm_source=generator&theme=0&view=list&t=0`;
            // 트랙은 compact 모드로 더 작게, 앨범/플레이리스트는 기본 크기
            const isTrack = spotifyType === 'track';
            
            // Spotify 정보 가져오기 (제목, 아티스트, 썸네일)
            let spotifyInfo = { title: null, artist: null, thumbnail: null };
            
            // 검색 결과에서 선택한 경우 저장된 정보 우선 사용
            if (selectedSpotifyInfo && selectedSpotifyInfo.url === url) {
                spotifyInfo.title = selectedSpotifyInfo.title;
                spotifyInfo.artist = selectedSpotifyInfo.artist;
                console.log('검색 결과에서 선택한 정보 사용:', spotifyInfo);
            }
            
            // oEmbed API로 썸네일과 추가 정보 가져오기
            try {
                const oembedInfo = await getSpotifyInfo(url);
                // oEmbed에서 가져온 정보로 채우기 (검색 결과 정보가 없을 경우)
                if (!spotifyInfo.title) spotifyInfo.title = oembedInfo.title;
                if (!spotifyInfo.artist) spotifyInfo.artist = oembedInfo.artist;
                spotifyInfo.thumbnail = oembedInfo.thumbnail;
                console.log('Spotify 정보 (최종):', spotifyInfo);
                console.log('현재 섹션:', currentMediaSection);
                console.log('Spotify 타입:', spotifyType);
            } catch (error) {
                console.error('Spotify 정보 가져오기 실패:', error);
            }
            
            // 사용 후 초기화
            selectedSpotifyInfo = null;
            
            // 노래 섹션에 트랙을 추가하는 경우, 제목과 가수를 자동으로 입력 칸에 추가
            if (currentMediaSection === 'song' && spotifyType === 'track' && spotifyInfo.title && spotifyInfo.artist) {
                console.log('노래 자동 입력 실행:', spotifyInfo);
                const songTextInput = document.getElementById('song-text');
                if (!songTextInput) {
                    console.error('song-text 입력 칸을 찾을 수 없습니다.');
                } else {
                    const currentText = songTextInput.value.trim();
                    const newText = `${spotifyInfo.title} - ${spotifyInfo.artist}`;
                    
                    // 기존 텍스트가 있으면 줄바꿈으로 추가, 없으면 그대로 입력
                    if (currentText) {
                        songTextInput.value = currentText + '\n' + newText;
                    } else {
                        songTextInput.value = newText;
                    }
                    
                    // 자동 저장
                    if (!window.isLoadingHistory) {
                        DataManager.updateSection(currentMediaDate, 'song', songTextInput.value);
                        const entry = DataManager.getEntry(currentMediaDate);
                        DataManager.saveHistory(currentMediaDate, entry);
                    }
                    
                    // 높이 자동 조절
                    songTextInput.style.height = 'auto';
                    songTextInput.style.height = songTextInput.scrollHeight + 'px';
                }
            } else {
                console.log('자동 입력 조건 불일치:', {
                    section: currentMediaSection,
                    type: spotifyType,
                    hasTitle: !!spotifyInfo.title,
                    hasArtist: !!spotifyInfo.artist,
                    title: spotifyInfo.title,
                    artist: spotifyInfo.artist
                });
                
                // title만 있어도 자동 입력 시도
                if (currentMediaSection === 'song' && spotifyType === 'track' && spotifyInfo.title) {
                    console.log('title만으로 자동 입력 시도');
                    const songTextInput = document.getElementById('song-text');
                    if (songTextInput) {
                        const currentText = songTextInput.value.trim();
                        const newText = spotifyInfo.artist 
                            ? `${spotifyInfo.title} - ${spotifyInfo.artist}`
                            : spotifyInfo.title;
                        
                        if (currentText) {
                            songTextInput.value = currentText + '\n' + newText;
                        } else {
                            songTextInput.value = newText;
                        }
                        
                        // 자동 저장
                        if (!window.isLoadingHistory) {
                            DataManager.updateSection(currentMediaDate, 'song', songTextInput.value);
                            const entry = DataManager.getEntry(currentMediaDate);
                            DataManager.saveHistory(currentMediaDate, entry);
                        }
                        
                        // 높이 자동 조절
                        songTextInput.style.height = 'auto';
                        songTextInput.style.height = songTextInput.scrollHeight + 'px';
                    }
                }
            }
            
            mediaItem = {
                type: 'spotify',
                url: url,
                embedUrl: embedUrl,
                spotifyId: spotifyId,
                spotifyType: spotifyType,
                width: '300',
                height: isTrack ? '200' : '352', // 트랙은 200px (잘림 방지), 앨범/플레이리스트는 기본
                thumbnailUrl: spotifyInfo.thumbnail // 썸네일 URL 저장
            };
            } // Spotify 처리 끝
        } else if (currentMediaSection === 'place') {
            // 장소 섹션: 카카오맵만 허용
            const kakaoMapRegex = /map\.kakao\.com\/link\/map\/(.+)/;
            const match = url.match(kakaoMapRegex);
            
            if (!match && !selectedKakaoMapInfo) {
                alert('장소 섹션에는 카카오맵 링크만 추가할 수 있습니다.');
                return;
            }
            
            // 카카오맵 처리
            let placeName = '';
            let lat = '';
            let lng = '';
            
            if (selectedKakaoMapInfo && selectedKakaoMapInfo.url === url) {
                placeName = selectedKakaoMapInfo.placeName;
                lat = selectedKakaoMapInfo.lat;
                lng = selectedKakaoMapInfo.lng;
            } else if (match) {
                // URL에서 정보 추출
                const params = match[1].split(',');
                if (params.length >= 3) {
                    placeName = decodeURIComponent(params[0]);
                    lat = params[1];
                    lng = params[2];
                }
            }
            
            // 카카오맵 임베드 URL 생성 (iframe용)
            const embedUrl = `https://map.kakao.com/embed/${lng}/${lat}`;
            
            mediaItem = {
                type: 'kakao-map',
                url: url,
                embedUrl: embedUrl,
                placeName: placeName,
                lat: lat,
                lng: lng,
                width: '300',
                height: '200' // 최소 크기
            };
            
            selectedKakaoMapInfo = null; // 사용 후 초기화
        } else {
            // 이미지 URL 처리 - 압축 시도
            let imageUrl = url;
            try {
                // CORS 문제가 없을 경우에만 압축 시도
                imageUrl = await loadAndCompressImage(url);
            } catch (error) {
                console.log('이미지 압축 실패, 원본 사용:', error);
            }
            
            mediaItem = {
                type: 'image',
                url: imageUrl,
                originalUrl: url,
                width: '200px',
                height: 'auto'
            };
        }
    }

    if (!window.isLoadingHistory) {
        DataManager.addMedia(currentMediaDate, currentMediaSection, mediaItem);
        renderMedia(currentMediaSection, DataManager.getEntry(currentMediaDate).media[currentMediaSection]);
        const entry = DataManager.getEntry(currentMediaDate);
        DataManager.saveHistory(currentMediaDate, entry);
    }
    
    // 입력 필드 초기화
    fileInput.value = '';
    urlInput.value = '';
    document.getElementById('media-modal').classList.remove('active');
}

// 미니 캘린더
let miniCalendarDate = new Date();
let miniCalendarCallback = null; // 날짜 선택 시 콜백 함수

function showMiniCalendar(forTodo = false) {
    const modal = document.getElementById('mini-calendar-modal');
    if (forTodo) {
        miniCalendarDate = new Date();
    } else {
        miniCalendarDate = DateUtils.parseDate(currentDate);
    }
    renderMiniCalendar(miniCalendarDate.getFullYear(), miniCalendarDate.getMonth(), forTodo);
    modal.classList.add('active');
}

function renderMiniCalendar(year, month, forTodo = false) {
    const grid = document.getElementById('mini-calendar-grid');
    grid.innerHTML = '';

    const firstDay = new Date(year, month, 1);
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay());

    const datesWithEntries = DataManager.getDatesWithEntries();
    const today = DateUtils.getToday();

    const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
    weekdays.forEach(day => {
        const dayHeader = document.createElement('div');
        dayHeader.style.fontWeight = 'bold';
        dayHeader.style.textAlign = 'center';
        dayHeader.style.padding = '5px';
        dayHeader.textContent = day;
        grid.appendChild(dayHeader);
    });

    const currentDate = new Date(startDate);
    for (let i = 0; i < 42; i++) {
        const dayElement = document.createElement('div');
        dayElement.className = 'mini-calendar-day';
        dayElement.textContent = currentDate.getDate();

        const dateString = DateUtils.formatDate(currentDate);
        if (currentDate.getMonth() !== month) {
            dayElement.classList.add('other-month');
        }
        if (dateString === today) {
            dayElement.classList.add('today');
        }
        if (datesWithEntries.includes(dateString)) {
            dayElement.classList.add('has-entry');
        }

        dayElement.addEventListener('click', () => {
            if (forTodo && miniCalendarCallback) {
                miniCalendarCallback(dateString);
                document.getElementById('mini-calendar-modal').classList.remove('active');
            } else {
                showDiaryScreen(dateString);
                document.getElementById('mini-calendar-modal').classList.remove('active');
            }
        });

        grid.appendChild(dayElement);
        currentDate.setDate(currentDate.getDate() + 1);
    }

    document.getElementById('mini-calendar-month-year').textContent = `${year}년 ${month + 1}월`;
}

// 날짜 이동 (이전/다음 날)
function goToPreviousDay() {
    const date = DateUtils.parseDate(currentDate);
    date.setDate(date.getDate() - 1);
    const newDate = DateUtils.formatDate(date);
    showDiaryScreen(newDate);
}

function goToNextDay() {
    const date = DateUtils.parseDate(currentDate);
    date.setDate(date.getDate() + 1);
    const newDate = DateUtils.formatDate(date);
    showDiaryScreen(newDate);
}

function loadDiaryEntryFromHistory(entry) {
    // 히스토리 로드 중에는 다시 히스토리에 저장하지 않도록 플래그 설정
    window.isLoadingHistory = true;
    
    document.getElementById('diary-text').value = entry.diary || '';
    document.getElementById('song-text').value = entry.song || '';
    document.getElementById('place-text').value = entry.place || '';
    document.getElementById('food-text').value = entry.food || '';
    document.getElementById('word-text').value = entry.word || '';
    
    // 감사한 일 로드 (배열이면 줄바꿈으로 join, 문자열이면 그대로 사용)
    let gratitudeValue = '';
    if (entry.gratitude) {
        if (Array.isArray(entry.gratitude)) {
            gratitudeValue = entry.gratitude.filter(item => item && item.trim()).join('\n');
        } else {
            gratitudeValue = entry.gratitude;
        }
    }
    document.getElementById('gratitude-text').value = gratitudeValue;
    
    renderMedia('diary', entry.media?.diary || []);
    renderMedia('song', entry.media?.song || []);
    renderMedia('place', entry.media?.place || []);
    renderMedia('food', entry.media?.food || []);
    renderMedia('word', entry.media?.word || []);
    DataManager.saveEntry(currentDate, entry);
    
    // 모든 textarea 높이 자동 조절 (히스토리 로드 후)
    const sections = ['diary', 'song', 'place', 'food', 'word', 'gratitude'];
    sections.forEach(section => {
        const input = document.getElementById(`${section}-text`);
        if (input) {
            // 높이 자동 조절
            input.style.height = 'auto';
            input.style.height = input.scrollHeight + 'px';
        }
    });
    
    window.isLoadingHistory = false;
}

// 초기화
function init() {
    // SECURE_REFERRER_POLICY 전역 설정
    if (document.referrerPolicy) {
        document.referrerPolicy = 'strict-origin-when-cross-origin';
    }
    
    // 캘린더 초기화
    initCalendar();

    // 자동 저장 설정
    setupAutoSave();

    // Todo 리스트 렌더링
    renderTodoList();

    // 검색 기능 설정
    setupSearch();

    // 섹션별 모아보기 설정
    setupSectionView();

    // 이벤트 리스너
    document.getElementById('back-to-main').addEventListener('click', () => {
        showScreen('main-screen');
        initCalendar();
    });

    document.getElementById('back-to-main-link').addEventListener('click', () => {
        showScreen('main-screen');
        initCalendar();
    });

    // Todo 관련
    document.getElementById('add-todo-btn').addEventListener('click', () => {
        showTodoModal();
    });

    document.getElementById('save-todo-btn').addEventListener('click', saveTodo);
    document.getElementById('cancel-todo-btn').addEventListener('click', () => {
        document.getElementById('todo-modal').classList.remove('active');
    });

    document.getElementById('view-completed-btn').addEventListener('click', showCompletedModal);
    document.getElementById('close-completed-btn').addEventListener('click', () => {
        document.getElementById('completed-modal').classList.remove('active');
    });

    // 미디어 관련
    document.querySelectorAll('.add-media-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            showMediaModal(btn.dataset.section);
        });
    });

    document.getElementById('save-media-btn').addEventListener('click', saveMedia);
    document.getElementById('cancel-media-btn').addEventListener('click', () => {
        document.getElementById('media-modal').classList.remove('active');
        document.getElementById('media-file-input').value = '';
        document.getElementById('media-url-input').value = '';
        const spotifyResults = document.getElementById('spotify-results');
        if (spotifyResults) {
            spotifyResults.innerHTML = '';
            spotifyResults.style.display = 'none';
        }
    });
    
    // Spotify 검색 버튼
    const spotifySearchBtn = document.getElementById('spotify-search-btn');
    if (spotifySearchBtn) {
        spotifySearchBtn.addEventListener('click', () => {
            const query = document.getElementById('spotify-search-input').value.trim();
            if (query) {
                searchSpotify(query);
            }
        });
    }
    
    // Spotify 검색 입력에서 Enter 키
    const spotifySearchInput = document.getElementById('spotify-search-input');
    if (spotifySearchInput) {
        spotifySearchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                const query = document.getElementById('spotify-search-input').value.trim();
                if (query) {
                    searchSpotify(query);
                }
            }
        });
    }
    
    // 카카오맵 검색 버튼
    const kakaoMapSearchBtn = document.getElementById('kakao-map-search-btn');
    if (kakaoMapSearchBtn) {
        kakaoMapSearchBtn.addEventListener('click', () => {
            const query = document.getElementById('kakao-map-search-input').value.trim();
            if (query) {
                searchKakaoMap(query);
            }
        });
    }
    
    // 카카오맵 검색 입력 필드 Enter 키
    const kakaoMapSearchInput = document.getElementById('kakao-map-search-input');
    if (kakaoMapSearchInput) {
        kakaoMapSearchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                const query = document.getElementById('kakao-map-search-input').value.trim();
                if (query) {
                    searchKakaoMap(query);
                }
            }
        });
    }
    
    // Enter 키로 미디어 저장
    document.getElementById('media-url-input').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            saveMedia();
        }
    });


    // 날짜 클릭 시 미니 캘린더
    document.getElementById('diary-date').addEventListener('click', () => {
        miniCalendarCallback = null;
        showMiniCalendar(false);
    });

    // 미니 캘린더 네비게이션
    document.getElementById('mini-prev-month').addEventListener('click', () => {
        const newDate = new Date(miniCalendarDate);
        newDate.setMonth(newDate.getMonth() - 1);
        miniCalendarDate = newDate;
        const forTodo = miniCalendarCallback !== null;
        renderMiniCalendar(miniCalendarDate.getFullYear(), miniCalendarDate.getMonth(), forTodo);
    });

    document.getElementById('mini-next-month').addEventListener('click', () => {
        const newDate = new Date(miniCalendarDate);
        newDate.setMonth(newDate.getMonth() + 1);
        miniCalendarDate = newDate;
        const forTodo = miniCalendarCallback !== null;
        renderMiniCalendar(miniCalendarDate.getFullYear(), miniCalendarDate.getMonth(), forTodo);
    });

    // 날짜 이동 (이전/다음 날)
    document.getElementById('undo-btn').addEventListener('click', goToPreviousDay);
    document.getElementById('redo-btn').addEventListener('click', goToNextDay);

    // 이미지 확대 모달 닫기
    document.getElementById('close-image-modal').addEventListener('click', () => {
        document.getElementById('image-modal').classList.remove('active');
    });

    // 모달 외부 클릭 시 닫기
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('active');
            }
        });
    });
}

// 페이지 로드 시 초기화
document.addEventListener('DOMContentLoaded', init);

