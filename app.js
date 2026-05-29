/**
 * 당 스캐너 & 저당 큐레이션 :: 안먹었당 APP ENGINE
 */

const app = (() => {
  // 1. 애플리케이션 상태 (State)
  const state = {
    totalSugar: 12,       // 오늘 먹은 총 당류 (g)
    sugarLimit: 50,       // 권장 당류 상한선 (g)
    savedSugarTotal: 36,  // 누적 절약한 당류 (g) - 36g(각설탕 12개) 기본 세이브된 상태로 유쾌하게 제공!
    swapsCount: 2,        // 누적 저당 스왑 횟수
    waterDrank: 1000,     // 누적 음용수 (ml)
    walkTime: 20,         // 누적 산책 시간 (분)
    squatsDone: 0,        // 누적 스쿼트 횟수
    userScore: 400,       // 활동점수
    detoxMissions: {
      water: false,
      walk: false,
      squat: false
    },
    currentTab: 'home',
    scannedProduct: null,
    
    // 제품 정보 데이터베이스 (바코드/OCR 연동 프리셋)
    products: {
      cola: {
        name: '코카콜라 클래식 (350ml)',
        sugar: 38,
        cubes: 13,
        emoji: '🥤',
        badge: 'SUGAR CRITICAL',
        rating: 'bad',
        shock: '⚠️ 단 1캔으로 일일 권장량의 76%를 충족합니다! 심한 혈당 스파이크를 유발합니다.',
        alt: {
          name: '코카콜라 제로 (350ml)',
          sugar: 0,
          cubes: 0,
          emoji: '🧼',
          savedCubes: 13
        }
      },
      latte: {
        name: '바닐라 라떼 (L)',
        sugar: 45,
        cubes: 15,
        emoji: '☕',
        badge: 'SUGAR CRITICAL',
        rating: 'bad',
        shock: '⚠️ 에스프레소의 쓴맛 뒤에 각설탕 15개 분량의 액상과당이 숨겨져 있습니다!',
        alt: {
          name: '알룰로스 변경 바닐라라떼',
          sugar: 4,
          cubes: 1,
          emoji: '🧪',
          savedCubes: 14
        }
      },
      tanghulu: {
        name: '딸기 탕후루 (1꼬치)',
        sugar: 24,
        cubes: 8,
        emoji: '🍓',
        badge: 'SUGAR ALERT',
        rating: 'bad',
        shock: '⚠️ 겉면의 설탕 코팅이 혈류에 5분 내로 흡수되어 급격한 고혈당을 부릅니다.',
        alt: {
          name: '라이트 제로 탕후루 (이소말트)',
          sugar: 2,
          cubes: 0.5,
          emoji: '🍭',
          savedCubes: 7.5
        }
      },
      cookie: {
        name: '초코칩 쿠키 (1개)',
        sugar: 18,
        cubes: 6,
        emoji: '🍪',
        badge: 'SUGAR CAUTION',
        rating: 'warning',
        shock: '⚠️ 포화지방과 함께 혈중 당 농도를 올려 식후 피로감과 집중력 저하를 초래합니다.',
        alt: {
          name: '프로틴 무설탕 초코쿠키',
          sugar: 1,
          cubes: 0,
          emoji: '💪',
          savedCubes: 6
        }
      }
    },
    
    // 저당 지도 스팟 데이터
    spots: {
      mega: {
        category: 'CAFÉ OPTIONS',
        name: '메가커피 역삼역점',
        distance: '내 위치에서 180m (도보 2.5분)',
        stocks: [
          { name: '라이트 아일랜드 티 (알룰로스)', stock: '주문 가능 🟢' },
          { name: '바닐라 라떼 (라이트 시럽 변경)', stock: '상시 변경 가능 🟢' },
          { name: '스테비아 초코 스노우 프라페', stock: '재고 8개 남음 🟡' }
        ]
      },
      gs25: {
        category: 'CONVENIENCE',
        name: 'GS25 역삼디오빌점',
        distance: '내 위치에서 110m (도보 1.5분)',
        stocks: [
          { name: '코카콜라 제로 500ml', stock: '재고 14개 🟢' },
          { name: '라라스윗 초콜릿 초코바', stock: '재고 2개 (품절임박) 🔴' },
          { name: '자연원 무설탕 레몬에이드', stock: '재고 6개 🟢' }
        ]
      },
      cu: {
        category: 'CONVENIENCE',
        name: 'CU 강남아너스빌점',
        distance: '내 위치에서 280m (도보 4분)',
        stocks: [
          { name: '라라스윗 바닐라 초코바', stock: '재고 4개 🟡' },
          { name: '티젠 콤부차 파인애플', stock: '재고 12개 🟢' },
          { name: '제로 웰치스 샤인머스캣', stock: '재고 8개 🟢' }
        ]
      },
      starbucks: {
        category: 'CAFÉ OPTIONS',
        name: '스타벅스 역삼대로점',
        distance: '내 위치에서 320m (도보 5분)',
        stocks: [
          { name: '라이트 바닐라 시럽 변경 커스텀', stock: '언제든 커스텀 가능 🟢' },
          { name: '유자 민트 티 (시럽 빼고 대체당)', stock: '커스텀 가능 🟢' }
        ]
      }
    }
  };

  // 2. 물리 캔버스 제어 변수들
  let canvas, ctx;
  let animationId = null;
  let sugarCubes = [];
  let physicsRunning = false;
  
  // 3D 입체형 각설탕 드로잉 캐시
  let cubeImageCache = null;

  // 3. 초기화
  const init = () => {
    setupEventListeners();
    updateTime();
    setInterval(updateTime, 60000); // 1분마다 모의 폰 시계 업데이트
    
    // 첫 화면 렌더링
    updateDashboardUI();
    
    // Canvas 준비
    canvas = document.getElementById('sugar-physics-canvas');
    if (canvas) {
      ctx = canvas.getContext('2d');
      resizeCanvas();
      window.addEventListener('resize', resizeCanvas);
    }
    
    // 팁 무작위 변경
    changeRandomTip();
  };

  // 폰 시계 업데이트
  const updateTime = () => {
    const timeEl = document.getElementById('status-time');
    if (timeEl) {
      const now = new Date();
      let hours = now.getHours();
      let minutes = now.getMinutes();
      hours = hours < 10 ? '0' + hours : hours;
      minutes = minutes < 10 ? '0' + minutes : minutes;
      timeEl.textContent = `${hours}:${minutes}`;
    }
  };

  // 탭 네비게이션 라우팅
  const switchTab = (tabId, element) => {
    state.currentTab = tabId;
    
    // 모든 탭 버튼과 뷰 비활성화
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    document.querySelectorAll('.tab-view').forEach(view => view.classList.remove('active'));
    
    // 선택된 탭 활성화
    element.classList.add('active');
    const activeView = document.getElementById(`tab-${tabId}`);
    if (activeView) activeView.classList.add('active');
    
    // 탭 이동 시 물리 캔버스 정지
    stopPhysicsSimulation();
    
    // 결과 모달 닫기
    hideScanResult();
    
    // 탭별 추가 액션
    if (tabId === 'home') {
      updateDashboardUI();
    } else if (tabId === 'curation') {
      updateLeaderboardUI();
    } else if (tabId === 'profile') {
      updateProfileUI();
    }
  };

  // 4. 대시보드 렌더링 로직 (캐릭터 Morphing 핵심)
  const updateDashboardUI = () => {
    const ratio = Math.max(0, state.totalSugar) / state.sugarLimit;
    const percentage = Math.round(ratio * 100);
    
    // 당량 텍스트들 반영
    document.getElementById('sugar-current-text').textContent = Math.round(state.totalSugar);
    document.getElementById('sugar-percentage').textContent = `${percentage}%`;
    document.getElementById('sugar-cubes-text').textContent = `${(state.totalSugar / 3).toFixed(1)}개`;
    
    // 원형 프로그레스바 링 애니메이션
    const ring = document.getElementById('sugar-progress-ring');
    if (ring) {
      const radius = ring.r.baseVal.value;
      const circumference = radius * 2 * Math.PI;
      const offset = circumference - (Math.min(ratio, 1) * circumference);
      ring.style.strokeDashoffset = offset;
      
      // 당 섭취량별 색상 스위칭
      if (ratio <= 0.5) {
        ring.style.stroke = 'var(--neon-green)';
        document.getElementById('sugar-percentage').className = 'stat-value text-green';
      } else if (ratio <= 1.0) {
        ring.style.stroke = 'var(--neon-yellow)';
        document.getElementById('sugar-percentage').className = 'stat-value text-yellow';
      } else if (ratio <= 1.6) {
        ring.style.stroke = 'var(--neon-red)';
        document.getElementById('sugar-percentage').className = 'stat-value text-red';
      } else {
        ring.style.stroke = 'var(--neon-purple)';
        document.getElementById('sugar-percentage').className = 'stat-value text-purple';
      }
    }

    // 캐릭터 클래스 및 UI 반영
    const charContainer = document.getElementById('character-container');
    const charImg = document.getElementById('character-img');
    const charName = document.getElementById('char-name');
    const charDesc = document.getElementById('char-state-desc');
    const aura = document.getElementById('character-aura');
    const badge = document.getElementById('header-sugar-badge');
    
    // 캐릭터 클래스 초기화
    charContainer.className = 'character-container';
    
    if (state.totalSugar <= 25) {
      // 1. CLEAN (안전)
      charContainer.classList.add('clean');
      if (charImg) charImg.src = 'dodu_png/3.png';
      charName.textContent = '두두 (상쾌함 🌱)';
      charDesc.textContent = '몸에 당류가 적어 망토를 입고 가뿐하게 날아다니는 상쾌한 두두입니다! 아주 완벽해요!';
      aura.style.background = 'var(--neon-green)';
      aura.style.opacity = '0.15';
      badge.innerHTML = '<span class="dot green"></span><span class="label">안전</span>';
    } 
    else if (state.totalSugar <= 50) {
      // 2. WARNING (통통/식곤증)
      charContainer.classList.add('warning');
      if (charImg) charImg.src = 'dodu_png/15.png';
      charName.textContent = '두두 (식곤증.. 🥱)';
      charDesc.textContent = '식사 후 혈당이 오르며 두두가 졸음 하품을 늘어지게 하기 시작했어요. 저당 옵션을 선택해 보세요!';
      aura.style.background = 'var(--neon-yellow)';
      aura.style.opacity = '0.2';
      badge.innerHTML = '<span class="dot yellow"></span><span class="label">식곤증 주의</span>';
    } 
    else if (state.totalSugar <= 80) {
      // 3. SPIKE! (당 스파이크 터짐)
      charContainer.classList.add('spike');
      if (charImg) charImg.src = 'dodu_png/16.png';
      charName.textContent = '두두 (SPIKE! 💣)';
      charDesc.textContent = '당 100% 급초과! 혈당 스파이크의 강한 충격에 두두가 눈이 번쩍 뜨이고 기겁하며 놀라고 있어요!';
      aura.style.background = 'var(--neon-red)';
      aura.style.opacity = '0.35';
      badge.innerHTML = '<span class="dot red"></span><span class="label">스파이크 경보!</span>';
    } 
    else {
      // 4. SUGAR CRASH (완전 지침/슬픔)
      charContainer.classList.add('crash');
      if (charImg) charImg.src = 'dodu_png/14.png';
      charName.textContent = '두두 (CRASHED.. 🤮)';
      charDesc.textContent = '급격한 고혈당 연소 뒤의 탈진! 기운이 전부 빠진 두두가 슬픈 얼굴로 축 늘어져 기력을 잃었습니다. 물 마시기로 해독이 급해요!';
      aura.style.background = 'var(--neon-purple)';
      aura.style.opacity = '0.4';
      badge.innerHTML = '<span class="dot purple"></span><span class="label">슈가 크래쉬</span>';
    }
  };

  // 디톡스 미션 완료 로직
  const completeMission = (missionId, decreaseAmount, element) => {
    // 이미 완료했거나 당이 0 이하인 경우 방지
    if (state.totalSugar <= 0) {
      showToast('이미 충분히 깨끗한 혈당 상태입니다! 🌿', 'info');
      return;
    }
    
    // 점수 차감
    state.totalSugar = Math.max(0, state.totalSugar - decreaseAmount);
    
    // 미션 활동 스탯 누적 및 점수 획득 토스트 출력
    let scoreGained = 0;
    if (missionId === 'water') {
      state.waterDrank += 500;
      scoreGained = 50; // 물 500ml = 50점
    } else if (missionId === 'walk') {
      state.walkTime += 10;
      scoreGained = 75; // 산책 10분 = 75점
    } else if (missionId === 'squat') {
      state.squatsDone += 20;
      scoreGained = 90; // 스쿼트 20회 = 90점
    }
    
    // 미션 아이템 UI 변경
    element.classList.add('completed');
    
    // 축하 토스트 및 캐릭터 점프 리액션 트리거
    showToast(`디톡스 완료! 당 ${decreaseAmount}g 차감 & 점수 +${scoreGained}점! 🏆`, 'success');
    
    // 두두 캐릭터 따봉(5.png) 또는 축하 박수(26.png) 이미지로 일시 교체
    const charImg = document.getElementById('character-img');
    if (charImg) {
      charImg.src = 'dodu_png/26.png';
      charImg.style.transform = 'scale(1.2) translateY(-15px)';
      
      setTimeout(() => {
        charImg.style.transform = '';
        updateDashboardUI(); // 대시보드 상태 갱신
      }, 1500);
    } else {
      updateDashboardUI();
    }
    
    // 3초 뒤 미션 다시 활성화 (체험 편의를 위해)
    setTimeout(() => {
      element.classList.remove('completed');
    }, 4000);
  };

  // 5. 스캐너 및 물리 캔버스 (각설탕 폭포 시뮬레이션)
  const resizeCanvas = () => {
    if (canvas) {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;
    }
  };

  // 모의 스캔 트리거
  const triggerScan = (productKey) => {
    const product = state.products[productKey];
    if (!product) return;
    
    state.scannedProduct = product;
    
    // 결과 모달이 열려 있었다면 일시 닫기
    hideScanResult();
    
    // 레이저 라인 컬러링 변경 및 분석 스켈레톤 액션 시뮬레이션
    const laser = document.querySelector('.laser-line');
    if (laser) {
      laser.style.background = 'linear-gradient(to right, transparent, var(--neon-red), transparent)';
      laser.style.boxShadow = '0 0 10px var(--neon-red)';
    }
    
    showToast(`${product.name} 스캔 중...`, 'info');
    
    setTimeout(() => {
      if (laser) {
        laser.style.background = '';
        laser.style.boxShadow = '';
      }
      
      // 물리 효과 시작!
      startPhysicsSimulation(product.cubes);
    }, 1200);
  };

  // 2D 물리 엔진 설탕비 낙하 시뮬레이터
  const startPhysicsSimulation = (cubeCount) => {
    stopPhysicsSimulation();
    resizeCanvas();
    
    physicsRunning = true;
    sugarCubes = [];
    
    const count = Math.min(30, cubeCount); // 너무 많이 렉 걸리는 것 방지
    
    // 각설탕 객체 배열 생성
    for (let i = 0; i < count; i++) {
      sugarCubes.push({
        x: Math.random() * (canvas.width - 40) + 20,
        y: -30 - (i * 25), // 일렬로 순차 낙하
        size: 16,
        vx: Math.random() * 4 - 2,
        vy: 0,
        rotation: Math.random() * Math.PI * 2,
        vrotation: Math.random() * 0.1 - 0.05,
        gravity: 0.35,
        bounce: 0.45,
        friction: 0.98,
        color: '#ffffff',
        active: true
      });
    }

    animatePhysics();
    showToast(`⚠️ 설탕 폭격! 각설탕 ${cubeCount}개가 쏟아집니다!`, 'error');
    
    // 3.5초 뒤 캔버스 물리 정지 및 결과 모달 팝업
    setTimeout(() => {
      showScanResult();
    }, 3200);
  };

  // 물리 애니메이션 루프
  const animatePhysics = () => {
    if (!physicsRunning) return;
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    let allStopped = true;
    
    sugarCubes.forEach(cube => {
      if (cube.active) {
        // 속도 및 중력 가속도 반영
        cube.vy += cube.gravity;
        cube.vx *= cube.friction;
        
        cube.x += cube.vx;
        cube.y += cube.vy;
        cube.rotation += cube.vrotation;
        
        // 바닥 충돌
        const ground = canvas.height - cube.size - 60; // Dangle 캐릭터 높이 감안한 라인
        if (cube.y >= ground) {
          cube.y = ground;
          cube.vy = -cube.vy * cube.bounce;
          cube.vx += Math.random() * 2 - 1; // 튕길 때 무작위 수평 힘
          
          if (Math.abs(cube.vy) < 0.8) {
            cube.vy = 0;
            cube.vrotation = 0;
            // 완전히 안정이 흐르면 움직임 스톱
            if (Math.abs(cube.vx) < 0.2) {
              cube.active = false;
            }
          }
        }
        
        // 벽면 충돌
        if (cube.x <= 0 || cube.x >= canvas.width - cube.size) {
          cube.vx = -cube.vx * cube.bounce;
        }
        
        allStopped = false;
      }
      
      // 각설탕 드로잉 (3D 효과를 살려 큐브로 그리기)
      drawCube(cube.x, cube.y, cube.size, cube.rotation);
    });
    
    if (!allStopped) {
      animationId = requestAnimationFrame(animatePhysics);
    }
  };

  // 3D 큐브 그리기 함수 (Canvas Gradient 사용)
  const drawCube = (x, y, size, angle) => {
    ctx.save();
    ctx.translate(x + size / 2, y + size / 2);
    ctx.rotate(angle);
    
    // 입체감 있는 각설탕을 그리기 위해 다면체 드로잉
    const s = size / 2;
    
    // 그림자 효과
    ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 4;
    
    // 정면 (흰색 광택 그라데이션)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-s, -s);
    ctx.lineTo(s, -s);
    ctx.lineTo(s, s);
    ctx.lineTo(-s, s);
    ctx.closePath();
    ctx.fill();
    
    // 그림자 클리어해서 측면엔 안 겹치게 함
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    
    // 우측/하단 어두운 면 (입체감용 그레이 스케일)
    ctx.fillStyle = '#e2e7ec';
    ctx.beginPath();
    ctx.moveTo(s, -s);
    ctx.lineTo(s + s*0.3, -s*0.7);
    ctx.lineTo(s + s*0.3, s*1.3);
    ctx.lineTo(s, s);
    ctx.closePath();
    ctx.fill();
    
    // 상단 면 (더 밝은 면)
    ctx.fillStyle = '#f6f8fa';
    ctx.beginPath();
    ctx.moveTo(-s, -s);
    ctx.lineTo(s, -s);
    ctx.lineTo(s + s*0.3, -s*0.7);
    ctx.lineTo(-s + s*0.3, -s*0.7);
    ctx.closePath();
    ctx.fill();
    
    // 각 테두리 연한 드로잉
    ctx.strokeStyle = 'rgba(0,0,0,0.06)';
    ctx.lineWidth = 1;
    ctx.stroke();
    
    ctx.restore();
  };

  const stopPhysicsSimulation = () => {
    physicsRunning = false;
    if (animationId) {
      cancelAnimationFrame(animationId);
      animationId = null;
    }
    if (ctx && canvas) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  };

  // 스캔 결과 모달 열기
  const showScanResult = () => {
    const modal = document.getElementById('scan-result-card');
    const prod = state.scannedProduct;
    if (!modal || !prod) return;
    
    // 데이터 바인딩
    document.getElementById('res-badge').textContent = prod.badge;
    document.getElementById('res-badge').className = `prod-badge ${prod.rating === 'bad' ? 'text-red' : 'text-yellow'}`;
    document.getElementById('res-name').textContent = prod.name;
    document.getElementById('res-sugar-value').textContent = `${prod.sugar}g`;
    document.getElementById('res-cubes-value').textContent = `${prod.cubes}개`;
    document.getElementById('res-shock-text').textContent = prod.shock;
    
    // 대안 데이터 바인딩
    document.getElementById('res-origin-emoji').textContent = prod.emoji;
    document.getElementById('res-origin-name').textContent = prod.name.split(' ')[0];
    document.getElementById('res-alt-emoji').textContent = prod.alt.emoji;
    document.getElementById('res-alt-name').textContent = prod.alt.name;
    document.getElementById('res-alt-name').style.color = 'var(--neon-green)';
    document.getElementById('res-tradein-text').textContent = `대체 옵션 교체 시, 각설탕 ${prod.alt.savedCubes}개를 즉시 아끼게 됩니다!`;
    
    modal.classList.remove('hidden');
    // 약간의 딜레이 뒤 슬라이드 업 클래스 부여
    setTimeout(() => {
      modal.classList.add('active');
    }, 50);
  };

  const hideScanResult = () => {
    const modal = document.getElementById('scan-result-card');
    if (modal) {
      modal.classList.remove('active');
      setTimeout(() => {
        modal.classList.add('hidden');
      }, 350);
    }
  };

  // '그냥 먹기' 행동 처리 (당 수치 대폭 상승, 캐릭터 "냠냠" 연출)
  const eatSugarItem = () => {
    const prod = state.scannedProduct;
    if (!prod) return;
    
    hideScanResult();
    stopPhysicsSimulation();
    
    // 홈 탭 버튼 활성화 상태 연동
    const homeBtn = document.getElementById('nav-home-btn');
    switchTab('home', homeBtn);
    
    // 두두가 생일 케이크(18.png)를 기쁘게 먹는 모션으로 임시 변경
    const charImg = document.getElementById('character-img');
    if (charImg) {
      charImg.src = 'dodu_png/18.png';
      charImg.style.transform = 'scale(1.15) translateY(-10px)';
    }
    
    showToast(`냠냠.. 두두가 당 폭탄 ${prod.name}을(를) 먹는 중! 🦖`, 'warning');
    
    setTimeout(() => {
      if (charImg) {
        charImg.style.transform = '';
      }
      
      state.totalSugar += prod.sugar;
      
      // 연기 폭발 효과 (POOF)를 캔버스상에 시뮬레이션
      triggerPoofSplash();
      
      // 대시보드 강제 갱신
      updateDashboardUI();
      
      showToast(`당 과다! 두두의 몸 안전 경보 발령!`, 'error');
    }, 1800);
  };

  // "POOF!" 연기 파티클 효과 트리거
  const triggerPoofSplash = () => {
    const charContainer = document.getElementById('character-container');
    if (!charContainer) return;
    
    const poof = document.createElement('div');
    poof.className = 'char-poof-ring';
    charContainer.appendChild(poof);
    
    // 1초 뒤 제거
    setTimeout(() => {
      poof.remove();
    }, 1000);
  };

  // '저당 대안으로 먹기' 행동 처리 (confetti 세레모니 및 무위험 당 섭취)
  const tradeInAlternative = () => {
    const prod = state.scannedProduct;
    if (!prod) return;
    
    hideScanResult();
    stopPhysicsSimulation();
    
    // 대안 전환 당 절약량 누적 및 스왑 횟수 증가
    const savedAmt = Math.max(0, prod.sugar - prod.alt.sugar);
    state.savedSugarTotal += savedAmt;
    state.swapsCount += 1;
    
    // 홈 탭 버튼 활성화 상태 연동
    const homeBtn = document.getElementById('nav-home-btn');
    switchTab('home', homeBtn);
    
    // 하트 두두(2.png)로 일시 변경하여 기쁨 표현
    const charImg = document.getElementById('character-img');
    if (charImg) {
      charImg.src = 'dodu_png/2.png';
      charImg.style.transform = 'scale(1.2)';
    }
    
    showToast(`저당 대안 전환! 당 스파이크 안전 회피! ✨`, 'success');
    
    // 무위험 당 섭취 (제로 콜라는 0g, 알룰로스는 미미하게 적용)
    state.totalSugar += prod.alt.sugar;
    
    // 파티클 축하 효과
    triggerSparkleConfetti();
    
    setTimeout(() => {
      if (charImg) charImg.style.transform = '';
      updateDashboardUI();
    }, 1500);
  };

  // 무설탕 스왑 성공 시 스파클 세레모니
  const triggerSparkleConfetti = () => {
    const section = document.querySelector('.character-section');
    if (!section) return;
    
    for (let i = 0; i < 20; i++) {
      const sparkle = document.createElement('div');
      sparkle.className = 'green-confetti';
      sparkle.textContent = ['✨', '💚', '🌱', '⭐'][Math.floor(Math.random() * 4)];
      sparkle.style.left = `${Math.random() * 80 + 10}%`;
      sparkle.style.top = `${Math.random() * 30 + 10}%`;
      sparkle.style.fontSize = `${Math.random() * 12 + 10}px`;
      sparkle.style.animation = `float 1.5s ease-out forwards`;
      sparkle.style.transform = `scale(${Math.random() * 0.5 + 0.8})`;
      section.appendChild(sparkle);
      
      setTimeout(() => sparkle.remove(), 1500);
    }
  };

  // 6. 큐레이션 탭 동작
  const quickSwap = (savedSugar, alternativeName) => {
    showToast(`${alternativeName}로 스왑 성공! 각설탕 ${(savedSugar/3).toFixed(0)}개 세이브! 💚`, 'success');
    
    state.savedSugarTotal += savedSugar;
    state.swapsCount += 1;
    
    // 체형 감량 리액션
    const body = document.getElementById('character-body');
    if (body) {
      body.style.transform = 'scale(0.8)';
      setTimeout(() => {
        body.style.transform = '';
      }, 400);
    }
  };

  const applyRecipe = (savedSugar, recipeName) => {
    showToast(`레시피 기록 완료! ${recipeName} 음용 ☕`, 'success');
    
    state.savedSugarTotal += savedSugar;
    state.swapsCount += 1;
    
    // 저당으로 먹어서 당이 소폭만 오르는 것을 시뮬레이션
    state.totalSugar = Math.max(0, state.totalSugar + 2); // 단 2g만 증가
    updateDashboardUI();
  };

  // 7. 저당 지도 핀 상세 팝업 제어
  const showSpotDetail = (spotKey) => {
    const spot = state.spots[spotKey];
    const card = document.getElementById('spot-detail-card');
    if (!spot || !card) return;
    
    document.getElementById('spot-cat').textContent = spot.category;
    document.getElementById('spot-name').textContent = spot.name;
    document.getElementById('spot-distance').textContent = spot.distance;
    
    const stockList = document.getElementById('spot-stocks');
    stockList.innerHTML = '';
    
    spot.stocks.forEach(item => {
      const stockItem = document.createElement('div');
      stockItem.className = 'stock-item';
      
      // 품절 및 상태 강조 클래스 적용
      let stockColorClass = 'text-green';
      if (item.stock.includes('품절') || item.stock.includes('2개')) {
        stockColorClass = 'text-orange';
      }
      
      stockItem.innerHTML = `
        <span class="name">${item.name}</span>
        <span class="stock ${stockColorClass}">${item.stock}</span>
      `;
      stockList.appendChild(stockItem);
    });
    
    card.classList.remove('hidden');
  };

  const hideSpotDetail = () => {
    const card = document.getElementById('spot-detail-card');
    if (card) card.classList.add('hidden');
  };

  // 8. 마이페이지 실시간 정보 바인딩
  const updateProfileUI = () => {
    const savedSugarEl = document.getElementById('my-saved-sugar');
    const todayBarEl = document.getElementById('my-today-bar');
    
    if (savedSugarEl) {
      savedSugarEl.textContent = `${Math.round(state.savedSugarTotal)}g`;
    }
    
    if (todayBarEl) {
      const ratio = Math.max(0, state.totalSugar) / state.sugarLimit;
      todayBarEl.style.height = `${Math.min(100, ratio * 100)}%`;
      
      // 당 섭취량 수준에 맞춘 바 그래프 컬러 리액티브 매칭
      if (ratio <= 0.5) {
        todayBarEl.style.background = 'var(--neon-green)';
      } else if (ratio <= 1.0) {
        todayBarEl.style.background = 'var(--neon-yellow)';
      } else {
        todayBarEl.style.background = 'var(--neon-red)';
      }
    }
  };

  // 활동 점수 계산기 (가중치 적용 시스템)
  const calculateUserScore = () => {
    return (state.swapsCount * 100) + 
           Math.round(state.waterDrank / 10) + 
           (state.walkTime * 5) + 
           (state.squatsDone * 10) + 
           Math.round(state.savedSugarTotal * 2);
  };

  // 실시간 랭킹 보드 업데이트 로직 (김두두 유저 실시간 반영)
  const updateLeaderboardUI = () => {
    const listEl = document.getElementById('best-users-list');
    if (!listEl) return;
    
    // 현재 점수 최종 계산
    state.userScore = calculateUserScore();
    
    // 경쟁자 목록 생성
    const competitors = [
      { name: '백호두두럽 🐯', swaps: 9, water: 2500, walk: 40, squats: 100, saved: 135, isMe: false },
      { name: '당글두두최고 ⭐', swaps: 6, water: 1500, walk: 30, squats: 40, saved: 98, isMe: false },
      { name: '김두두 님 (나) 🐯', swaps: state.swapsCount, water: state.waterDrank, walk: state.walkTime, squats: state.squatsDone, saved: state.savedSugarTotal, isMe: true },
      { name: '저당스파이크저격수', swaps: 4, water: 1000, walk: 20, squats: 0, saved: 48, isMe: false },
      { name: '제로탄산만수무강', swaps: 2, water: 1000, walk: 10, squats: 0, saved: 36, isMe: false }
    ];
    
    // 각 이용자별 최종 점수 연산
    competitors.forEach(c => {
      if (!c.isMe) {
        c.score = (c.swaps * 100) + Math.round(c.water / 10) + (c.walk * 5) + (c.squats * 10) + Math.round(c.saved * 2);
      } else {
        c.score = state.userScore;
      }
    });
    
    // 점수 내림차순 정렬
    competitors.sort((a, b) => b.score - a.score);
    
    // 돔 출력
    listEl.innerHTML = '';
    competitors.forEach((c, idx) => {
      const item = document.createElement('div');
      item.className = `leaderboard-item rank-${idx + 1} ${c.isMe ? 'me' : ''}`;
      
      const desc = c.isMe 
        ? `스왑 ${c.swaps}회 🥤 | 물 ${c.water/1000}L 💧 | 산책 ${c.walk}분 👟 | 스쿼트 ${c.squats}회`
        : `스왑 ${c.swaps}회 | 물 ${c.water/1000}L | 산책 ${c.walk}분 | 스쿼트 ${c.squats}회`;
        
      item.innerHTML = `
        <span class="rank-badge">${idx + 1}</span>
        <div class="user-meta">
          <span class="user-name">${c.name}</span>
          <span class="user-desc">${desc}</span>
        </div>
        <span class="user-points">${c.score.toLocaleString()} 점</span>
      `;
      listEl.appendChild(item);
    });
  };

  // 데이터 전체 초기화 (마이페이지 편의 기능)
  const resetData = () => {
    state.totalSugar = 12;
    state.savedSugarTotal = 0;
    state.swapsCount = 0;
    state.waterDrank = 0;
    state.walkTime = 0;
    state.squatsDone = 0;
    state.userScore = 0;
    
    // 디톡스 미션 리스트 클리어 연출
    document.querySelectorAll('.mission-item').forEach(el => {
      el.classList.remove('completed');
    });
    
    updateDashboardUI();
    updateProfileUI();
    updateLeaderboardUI();
    
    showToast('혈당 및 절약 당 기록이 모두 초기화되었습니다! 🧼', 'info');
  };

  // 9. 공통 유틸리티: 인앱 토스트 알림창
  const showToast = (message, type = 'success') => {
    const container = document.getElementById('toast-container');
    if (!container) return;
    
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let emoji = '✨';
    if (type === 'error') emoji = '🚨';
    if (type === 'warning') emoji = '⚠️';
    if (type === 'info') emoji = 'ℹ️';
    
    toast.innerHTML = `
      <span class="toast-emoji">${emoji}</span>
      <span class="toast-text">${message}</span>
    `;
    
    container.appendChild(toast);
    
    // 3초 뒤에 자동 삭제
    setTimeout(() => {
      toast.remove();
    }, 3000);
  };

  // 팁 무작위 셔플
  const changeRandomTip = () => {
    const tips = [
      "음식 섭취 순서: 섬유질(채소) ➡️ 단백질(고기/생선) ➡️ 탄수화물/당 순서로 먹으면 혈당 스파이크가 억제됩니다.",
      "음료수를 고를 땐 영양성분표의 '당류(g)'를 꼭 확인하세요! 제로 음료는 액상과당 대신 스테비아, 알룰로스를 사용해 혈당에 영향이 거의 없습니다.",
      "식후 바로 눕거나 자는 습관은 혈당 스파이크와 역류성 식도염의 주범입니다. 10분만 걸어보세요!",
      "액상과당은 식이섬유가 전혀 없어 위장을 그냥 통과해 바로 간과 혈액으로 들어가기 때문에 당 폭탄 중 최고로 위험합니다.",
      "설탕 대신 알룰로스, 스테비아, 에리스리톨 같은 대체당을 요리에 활용하면 단맛은 그대로 유지하되 칼로리와 당은 0에 가깝습니다."
    ];
    const tipEl = document.getElementById('daily-tip');
    if (tipEl) {
      tipEl.textContent = tips[Math.floor(Math.random() * tips.length)];
    }
  };

  // 이벤트 바인더
  const setupEventListeners = () => {
    // 폰 프레임 내부 클릭 시 지도 디테일 팝업 영역 밖이면 닫기 기능
    const mainArea = document.getElementById('app-content');
    if (mainArea) {
      mainArea.addEventListener('click', (e) => {
        const spotCard = document.getElementById('spot-detail-card');
        const clickedPin = e.target.closest('.map-pin-g');
        const clickedCard = e.target.closest('#spot-detail-card');
        
        if (spotCard && !spotCard.classList.contains('hidden') && !clickedPin && !clickedCard) {
          hideSpotDetail();
        }
      });
    }
  };

  // 외부 노출 인터페이스 (public API)
  return {
    init,
    switchTab,
    completeMission,
    triggerScan,
    eatSugarItem,
    tradeInAlternative,
    quickSwap,
    applyRecipe,
    showSpotDetail,
    hideSpotDetail,
    updateProfileUI,
    updateLeaderboardUI,
    resetData
  };
})();

// DOM 완성 시 초기 구동
document.addEventListener('DOMContentLoaded', app.init);
