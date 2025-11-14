// 2秒ごとに表示する画像のリスト
let slideImages = ["1_nagara.png", "2_hansoku.gif", "3_gosoku.png", "4_herumet.gif", "5_herumet.gif", "6_tentou.gif", "7_kasa.png", "8_manar.png"];
let AUDIO_SRC = ["audio/1.mp3", "audio/2.mp3", "audio/3.mp3"];

// 画像のベースパス（必要に応じて変更。今回は images/ 直下想定）
const IMAGE_BASE_PATH = "images/";

// ------------------------------
// ログイン用のベタ書きユーザー定義
// ------------------------------
const users = [
    {
        username: "mi-terauchi@exedy.com",
        password: "miyu08711",
        robots: [{ id: "multi2" }, { id: "multi4" }, { id: "SR05_2502110006" }],
    },
    {
        username: "exedy",
        password: "exedy_admin",
        robots: [{ id: "multi2" }, { id: "SR05_2502110006" }],
    },
    {
        username: "1111",
        password: "1111",
        robots: [{ id: "multi2" }, { id: "SR05_2502110006" }],
    },
];
// 状態管理
let currentUser = null;
let selectedRobot = null;

let currentIndex = 0; // 次に表示する画像index
let isPlaying = false; // スライド＆音声が再生中かどうか
let slideTimerId = null; // 画像用 setTimeout ID

// 音声用
let bgAudio = null;
let audioLoopTimeoutId = null;

let lastHeaderClickTime = 0;
let longPressTimer = null;
// 次に再生する音声の index
let audioIndex = 0;

const AUDIO_LOOP_DELAY_MS = 5000;

// DOM
const mainImage = document.getElementById("mainImage");
const serverText = document.getElementById("serverText");

const loginPopup = document.getElementById("loginPopup");
const loginForm = document.getElementById("login-form");
const loginMessage = document.getElementById("loginmessage");

const robotPopup = document.getElementById("robotPopup");
const robotSelect = document.getElementById("robot-select");
const robotMessage = document.getElementById("message");
const robotSelectBtn = document.getElementById("select-btn");

const startupPopup = document.getElementById("startupPopup");
const startupBtn = document.getElementById("startupBtn");
const settingBtn = document.getElementById("settingBtn");

const controlPanelOverlay = document.getElementById("controlPanelOverlay");
const toggleButton = document.getElementById("toggleButton");

// ==============================
// 初期化
// ==============================
document.addEventListener("DOMContentLoaded", () => {
    setupClock();
    setupAudio(); // ★ 音声の初期化
    setupLogin();
    setupRobotSelection();
    setupStartupFlow();
    setupPasswordToggle();
    setupControlPanelTrigger();
    initFirstImage();
    initServerText();
});

// ==============================
// 時刻表示
// ==============================
function setupClock() {
    const timeEl = document.getElementById("current-time");
    if (!timeEl) return;

    function updateTime() {
        const now = new Date();
        const text =
            now.toLocaleDateString("ja-JP", {
                year: "numeric",
                month: "2-digit",
                day: "2-digit",
            }) +
            " " +
            now.toLocaleTimeString("ja-JP", {
                hour: "2-digit",
                minute: "2-digit",
            });
        timeEl.textContent = text;
    }

    updateTime();
    setInterval(updateTime, 10000);
}

// 配列をランダムに並べ替えて新しい配列を返す関数
function shuffleArray(array) {
    const arr = array.slice(); // 元の配列を壊さないようコピー
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

// ==============================
// 音声の初期化
// ==============================
function setupAudio() {
    bgAudio = new Audio(AUDIO_SRC[audioIndex]);
    bgAudio.loop = false; // 自動ループは使わない

    // bgAudio.addEventListener("ended", () => {
    //     if (!isPlaying) return;

    //     // 次の音声へ
    //     audioIndex = (audioIndex + 1) % AUDIO_SRC.length;

    //     audioLoopTimeoutId = setTimeout(() => {
    //         if (!isPlaying) return;
    //         bgAudio = new Audio(AUDIO_SRC[audioIndex]);
    //         setupAudioEvents(bgAudio); // ★ 重要
    //         bgAudio.play().catch((e) => console.error("再生失敗:", e));
    //     }, AUDIO_LOOP_DELAY_MS);
    // });

    bgAudio.addEventListener("ended", () => {
        if (!isPlaying) return;

        audioIndex++;

        // 最後まで行ったらランダムリセット
        if (audioIndex >= AUDIO_SRC.length) {
            AUDIO_SRC = shuffleArray(AUDIO_SRC);
            audioIndex = 0;
        }

        audioLoopTimeoutId = setTimeout(() => {
            if (!isPlaying) return;

            bgAudio = new Audio(AUDIO_SRC[audioIndex]);
            setupAudioEvents(bgAudio);
            bgAudio.play().catch(console.error);
        }, AUDIO_LOOP_DELAY_MS);
    });
}

// Audio に ended イベントなどを付け直す
function setupAudioEvents(audioObj) {
    audioObj.loop = false;

    audioObj.addEventListener("ended", () => {
        if (!isPlaying) return;

        audioIndex = (audioIndex + 1) % AUDIO_SRC.length;

        audioLoopTimeoutId = setTimeout(() => {
            if (!isPlaying) return;

            bgAudio = new Audio(AUDIO_SRC[audioIndex]);
            setupAudioEvents(bgAudio);
            bgAudio.play().catch((e) => console.error("再生失敗:", e));
        }, AUDIO_LOOP_DELAY_MS);
    });
}

function startAudio() {
    if (!bgAudio) {
        bgAudio = new Audio(AUDIO_SRC[audioIndex]);
        setupAudioEvents(bgAudio);
    }

    bgAudio.play().catch((e) => console.error("再生失敗:", e));
}

function pauseAudio() {
    if (!bgAudio) return;

    bgAudio.pause(); // currentTime を保持して止める

    // 次の音に切り替える待ち時間があれば止める
    if (audioLoopTimeoutId) {
        clearTimeout(audioLoopTimeoutId);
        audioLoopTimeoutId = null;
    }
}

// ==============================
// 初期画像・説明テキスト
// ==============================
function initFirstImage() {
    if (!mainImage) return;
    // 最初は1枚目を表示
    mainImage.src = IMAGE_BASE_PATH + slideImages[0];
    currentIndex = 1; // 次は2枚目から
}

function initServerText() {
    if (!serverText) return;
    const text = "ログイン → ロボット選択 → 「開始」ボタンで\n" + "自転車マナー啓発の画像が2秒ごとに切り替わります。";
    typeWriterEffect(text);
}

function typeWriterEffect(text, speed = 50) {
    if (!serverText) return;
    serverText.style.whiteSpace = "pre-line";
    serverText.innerHTML = "";

    let i = 0;
    function type() {
        if (i < text.length) {
            serverText.innerHTML = text.substring(0, i + 1) + '<span class="typing-cursor">|</span>';
            i++;
            setTimeout(type, speed);
        } else {
            serverText.innerHTML = text;
        }
    }
    type();
}

// ==============================
// ログイン処理
// ==============================
function setupLogin() {
    if (!loginPopup || !loginForm) return;

    // 初回表示でログインポップアップを見せる
    loginPopup.style.display = "flex";

    loginForm.addEventListener("submit", (e) => {
        e.preventDefault();

        const usernameInput = document.getElementById("username");
        const passwordInput = document.getElementById("password");

        const username = usernameInput.value.trim();
        const password = passwordInput.value;

        const user = users.find((u) => u.username === username && u.password === password);

        if (!user) {
            loginMessage.textContent = "ユーザーIDまたはパスワードが違います。";
            loginMessage.style.color = "#e53e3e";
            return;
        }

        currentUser = user;
        // loginMessage.textContent = `${user.displayName} でログインしました。`;
        // loginMessage.style.color = "#16a34a";

        setTimeout(() => {
            loginPopup.style.display = "none";
            openRobotPopup();
        }, 600);
    });
}

// ==============================
// ロボット選択
// ==============================
function setupRobotSelection() {
    if (!robotPopup || !robotSelect || !robotSelectBtn) return;

    robotSelectBtn.addEventListener("click", () => {
        const value = robotSelect.value;
        if (!value) {
            robotMessage.textContent = "ロボットを選択してください。";
            robotMessage.style.color = "#e53e3e";
            return;
        }

        selectedRobot = value;
        robotMessage.textContent = `ロボット「${value}」が選択されました。`;
        robotMessage.style.color = "#16a34a";

        setTimeout(() => {
            robotPopup.style.display = "none";
            if (startupPopup) {
                startupPopup.style.display = "flex";
            }
        }, 600);
    });
}

function openRobotPopup() {
    if (!robotPopup || !robotSelect || !currentUser) return;

    // セレクト初期化
    robotSelect.innerHTML = '<option value="">選択してください</option>';
    robotMessage.textContent = "";

    currentUser.robots.forEach((robot) => {
        const opt = document.createElement("option");
        opt.value = robot.id;
        opt.textContent = robot.label || robot.id;
        robotSelect.appendChild(opt);
    });

    robotPopup.style.display = "flex";
}

// ==============================
// 起動確認ポップアップ → 開始
// ==============================
function setupStartupFlow() {
    if (!startupPopup || !startupBtn) return;

    startupBtn.addEventListener("click", () => {
        if (!selectedRobot) {
            alert("先にロボットを選択してください。");
            return;
        }
        startupPopup.style.display = "none";
        startSlideshow();
        updateToggleButtonFromState();
    });

    if (settingBtn) {
        settingBtn.addEventListener("click", () => {
            alert("設定画面は現在準備中です。");
        });
    }
}

// ==============================
// スライドショー（2秒ごと）
// ==============================
// function showNextImage() {
//     if (!mainImage) return;

//     mainImage.src = IMAGE_BASE_PATH + slideImages[currentIndex];
//     currentIndex = (currentIndex + 1) % slideImages.length;

//     slideTimerId = setTimeout(() => {
//         if (isPlaying) {
//             showNextImage();
//         }
//     }, 10000);
// }
function showNextImage() {
    mainImage.src = IMAGE_BASE_PATH + slideImages[currentIndex];
    currentIndex++;

    if (currentIndex >= slideImages.length) {
        slideImages = shuffleArray(slideImages); // ★ こうなっていればOK
        currentIndex = 0;
    }

    slideTimerId = setTimeout(() => {
        if (isPlaying) showNextImage();
    }, 10000);
}

function startSlideshow() {
    if (isPlaying) return;
    isPlaying = true;

    // 画像用タイマークリア
    if (slideTimerId) {
        clearTimeout(slideTimerId);
        slideTimerId = null;
    }

    // 音声再開
    startAudio();

    // 画像再生開始
    showNextImage();
}

function stopSlideshow() {
    if (!isPlaying) return;
    isPlaying = false;

    // 画像止める
    if (slideTimerId) {
        clearTimeout(slideTimerId);
        slideTimerId = null;
    }

    // 音声も一時停止（位置保持）
    pauseAudio();
}

// 停止／開始ボタン表示
function updateToggleButtonFromState() {
    if (!toggleButton) return;

    if (isPlaying) {
        toggleButton.className = "control-button stop";
        toggleButton.innerHTML = '<i class="fas fa-pause"></i> 停止';
    } else {
        toggleButton.className = "control-button start";
        toggleButton.innerHTML = '<i class="fas fa-play"></i> 開始';
    }
}

// コントロールパネルのボタン表示を状態に合わせて更新
function updateToggleButtonFromState() {
    if (!toggleButton) return;

    if (isPlaying) {
        // 再生中 → 停止ボタン表示
        toggleButton.className = "control-button stop";
        toggleButton.innerHTML = '<i class="fas fa-pause"></i> 停止';
    } else {
        // 停止中 → 開始ボタン表示
        toggleButton.className = "control-button start";
        toggleButton.innerHTML = '<i class="fas fa-play"></i> 開始';
    }
}

// ==============================
// コントロールパネル開閉（ヘッダー）
// ==============================
function setupControlPanelTrigger() {
    const header = document.getElementById("header");
    if (!header || !controlPanelOverlay) return;

    // ダブルクリックで開く
    header.addEventListener("click", () => {
        const now = Date.now();
        if (now - lastHeaderClickTime < 600) {
            openControlPanel();
        }
        lastHeaderClickTime = now;
    });

    // 長押し（マウス）
    header.addEventListener("mousedown", () => {
        longPressTimer = setTimeout(openControlPanel, 1000);
    });
    header.addEventListener("mouseup", () => {
        if (longPressTimer) clearTimeout(longPressTimer);
    });
    header.addEventListener("mouseleave", () => {
        if (longPressTimer) clearTimeout(longPressTimer);
    });

    // 長押し（タッチ）
    header.addEventListener(
        "touchstart",
        (e) => {
            e.preventDefault();
            longPressTimer = setTimeout(openControlPanel, 1000);
        },
        { passive: false }
    );
    header.addEventListener(
        "touchend",
        (e) => {
            e.preventDefault();
            if (longPressTimer) clearTimeout(longPressTimer);
        },
        { passive: false }
    );

    // オーバーレイ背景クリックで閉じる
    controlPanelOverlay.addEventListener("click", (e) => {
        if (e.target === controlPanelOverlay) {
            closeControlPanel();
        }
    });
}

function openControlPanel() {
    if (!controlPanelOverlay) return;
    controlPanelOverlay.style.display = "flex";
}

function closeControlPanel() {
    if (!controlPanelOverlay) return;
    controlPanelOverlay.style.display = "none";
}

// ==============================
// コントロールパネルの「停止／開始」ボタン
// ==============================
function toggleApp() {
    if (!selectedRobot) {
        alert("先にログインとロボット選択をしてください。");
        return;
    }

    const mainContent = document.getElementById("mainContent");

    if (isPlaying) {
        // 停止：画像も音声も一時停止（位置保持）
        stopSlideshow();
        if (mainContent) mainContent.classList.add("app-disabled");
    } else {
        // 開始：止めた場所から再開
        startSlideshow();
        if (mainContent) mainContent.classList.remove("app-disabled");
    }

    updateToggleButtonFromState();
    closeControlPanel();
}

// HTMLから呼べるようにグローバル公開
window.closeControlPanel = closeControlPanel;
window.toggleApp = toggleApp;
window.homePose = homePose;
window.initPose = initPose;

// ==============================
// パスワードの目アイコン
// ==============================
function setupPasswordToggle() {
    const togglePassword = document.getElementById("togglePassword");
    const passwordInput = document.getElementById("password");
    if (!togglePassword || !passwordInput) return;

    togglePassword.addEventListener("click", function () {
        const type = passwordInput.getAttribute("type") === "password" ? "text" : "password";
        passwordInput.setAttribute("type", type);

        this.innerHTML = type === "password" ? '<i class="fa-solid fa-eye"></i>' : '<i class="fa-solid fa-eye-slash"></i>';
    });
}
// function typeWriterEffect(text, speed = 60, elementId = "serverText") {
//     if (isTyping || isAppStopped) return;

//     // 表示状態を変更
//     if (container) {
//         container.style.display = "block";
//     }

//     isTyping = true;
//     const element = document.getElementById(elementId);
//     element.style.whiteSpace = "pre-line";
//     element.innerHTML = "";
//     let i = 0;

//     function typeChar() {
//         if (i < text.length && !isAppStopped) {
//             element.innerHTML = text.substring(0, i + 1) + '<span class="typing-cursor">|</span>';
//             i++;
//             setTimeout(typeChar, speed);
//         } else {
//             element.innerHTML = text;
//             isTyping = false;
//         }
//     }
//     typeChar();
// }

// async function appStart() {
//     try {
//         // // 先に会話アプリを起動
//         // const a = await fetch(`${SERVER_URL}/appstart`, { method: "POST" });
//         // if (!a.ok) throw new Error("appstart failed");
//         // const aj = await a.json();
//         // console.log("appstart:", aj.status);

//         // 続けて ATM 再生を開始（画像切替＋mp3ループ）
//         const b = await fetch(`${SERVER_URL}/atm_start`, { method: "POST" });
//         if (!b.ok) throw new Error("atm_start failed");
//         const bj = await b.json();
//         console.log("atm_start:", bj.status);

//         closeControlPanel();
//     } catch (e) {
//         console.error(e);
//         alert("起動に失敗しました");
//     }
// }

// // コントロールパネル関連の関数
// function showControlPanel() {
//     document.getElementById("controlPanelOverlay").style.display = "flex";
// }

// function closeControlPanel() {
//     document.getElementById("controlPanelOverlay").style.display = "none";
// }

// function toggleApp() {
//     const toggleButton = document.getElementById("toggleButton");
//     const mainContent = document.getElementById("mainContent");

//     if (isAppStopped) {
//         // 開始
//         isAppStopped = false;
//         toggleButton.innerHTML = '<i class="fas fa-stop"></i> 停止';
//         toggleButton.className = "control-button stop";
//         mainContent.classList.remove("app-disabled");
//         // 開始時の関数を実行
//         conversationStart();
//         // 再生再開
//         resumePlayback();
//     } else {
//         // 停止
//         isAppStopped = true;
//         toggleButton.innerHTML = '<i class="fas fa-play"></i> 開始';
//         toggleButton.className = "control-button start";
//         mainContent.classList.add("app-disabled");
//         // 終了時の関数を実行
//         conversationStop();
//         // 再生停止（一時停止）
//         pausePlayback();
//     }
//     closeControlPanel();
// }

// //play.pyの一時停止
// function pausePlayback() {
//     fetch("/atm_pause", { method: "POST" })
//         .then((r) => r.json())
//         .then((data) => console.log("Paused:", data))
//         .catch((err) => console.error(err));
// }

// function resumePlayback() {
//     fetch("/atm_resume", { method: "POST" })
//         .then((r) => r.json())
//         .then((data) => console.log("Resumed:", data))
//         .catch((err) => console.error(err));
// }

// async function refreshApp() {
//     const btn = document.querySelector(".control-button.refresh");
//     showButtonSpinner(btn);
//     disableAllControlButtons();
//     // window.location.reload();
//     try {
//         const response = await fetch(`${SERVER_URL}/restart`, {
//             method: "POST",
//         });
//         if (response.ok) {
//             const data = await response.json();
//             console.log(data.status);
//             await sleep(3000);
//             closeControlPanel();
//         } else {
//             console.error("エラーが発生しました。ステータス:", response.status);
//             alert("エラーが発生しました");
//         }
//     } catch (error) {
//         console.error("リクエストに失敗しました:", error);
//         alert("リクエストに失敗しました");
//     } finally {
//         hideButtonSpinner(btn);
//         enableAllControlButtons();
//     }
// }

// async function promptReload() {
//     const btn = document.querySelector(".control-button.reload");
//     showButtonSpinner(btn);
//     disableAllControlButtons();
//     // window.location.reload();
//     try {
//         const response = await fetch(`${SERVER_URL}/reload`, {
//             method: "POST",
//         });
//         if (response.ok) {
//             const data = await response.json();
//             console.log(data.status);
//             await sleep(5000);
//             closeControlPanel();
//         } else {
//             console.error("エラーが発生しました。ステータス:", response.status);
//             alert("エラーが発生しました");
//         }
//     } catch (error) {
//         console.error("リクエストに失敗しました:", error);
//         alert("リクエストに失敗しました");
//     } finally {
//         hideButtonSpinner(btn);
//         enableAllControlButtons();
//     }
// }

async function initPose() {
    const btn = document.querySelector(".control-button.initpose");
    showButtonSpinner(btn);
    disableAllControlButtons();
    try {
        const response = await fetch(`${SERVER_URL}/initpose`, {
            method: "POST",
        });
        if (response.ok) {
            const data = await response.json();
            console.log(data.status);
            closeControlPanel();
        } else {
            console.error("エラーが発生しました。ステータス:", response.status);
            alert("エラーが発生しました");
        }
    } catch (error) {
        console.error("リクエストに失敗しました:", error);
        alert("リクエストに失敗しました");
    } finally {
        hideButtonSpinner(btn);
        enableAllControlButtons();
    }
}

async function homePose() {
    const btn = document.querySelector(".control-button.homepose");
    // showButtonSpinner(btn);
    // disableAllControlButtons();
    closeControlPanel();

    try {
        const response = await fetch(`${SERVER_URL}/homepose`, {
            method: "POST",
        });
        if (response.ok) {
            const data = await response.json();
            console.log(data.status);
            // closeControlPanel();
        } else {
            console.error("エラーが発生しました。ステータス:", response.status);
            alert("エラーが発生しました");
        }
    } catch (error) {
        console.error("リクエストに失敗しました:", error);
        alert("リクエストに失敗しました");
        // } finally {
        //     hideButtonSpinner(btn);
        //     enableAllControlButtons();
    }
}

// // ヘッダーのイベントリスナー
// document.getElementById("header").addEventListener("mousedown", function (e) {
//     longPressTimer = setTimeout(showControlPanel, 1000);
// });

// document.getElementById("header").addEventListener("mouseup", function (e) {
//     if (longPressTimer) {
//         clearTimeout(longPressTimer);
//         longPressTimer = null;
//     }
// });

// document.getElementById("header").addEventListener("mouseleave", function (e) {
//     if (longPressTimer) {
//         clearTimeout(longPressTimer);
//         longPressTimer = null;
//     }
// });

// // タッチイベント
// document.getElementById("header").addEventListener(
//     "touchstart",
//     function (e) {
//         e.preventDefault(); // デフォルト動作を防ぐ
//         longPressTimer = setTimeout(showControlPanel, 1000);
//     },
//     { passive: false }
// );

// document.getElementById("header").addEventListener(
//     "touchend",
//     function (e) {
//         e.preventDefault();
//         if (longPressTimer) {
//             clearTimeout(longPressTimer);
//             longPressTimer = null;
//         }
//     },
//     { passive: false }
// );

// // ダブルクリック/ダブルタップ
// document.getElementById("header").addEventListener(
//     "click",
//     function (e) {
//         const currentTime = new Date().getTime();
//         const timeDiff = currentTime - lastClickTime;

//         if (timeDiff < 1000) {
//             showControlPanel();
//         }

//         lastClickTime = currentTime;
//     },
//     { passive: false }
// );

// // オーバーレイクリックで閉じる
// document.getElementById("controlPanelOverlay").addEventListener("click", function (e) {
//     if (e.target === this) {
//         closeControlPanel();
//     }
// });

// function showButtonSpinner(btn) {
//     // もとのHTMLを保存
//     if (!btn.dataset.originalHtml) {
//         btn.dataset.originalHtml = btn.innerHTML;
//     }
//     btn.innerHTML += ' <i class="fas fa-spinner spinner"></i>';
//     btn.disabled = true;
// }

// function hideButtonSpinner(btn) {
//     if (btn.dataset.originalHtml) {
//         btn.innerHTML = btn.dataset.originalHtml;
//     }
//     btn.disabled = false;
// }

// function disableAllControlButtons() {
//     document.querySelectorAll(".control-button").forEach((btn) => (btn.disabled = true));
// }
// function enableAllControlButtons() {
//     document.querySelectorAll(".control-button").forEach((btn) => (btn.disabled = false));
// }

// function sleep(ms) {
//     return new Promise((resolve) => setTimeout(resolve, ms));
// }

// document.getElementById("login-form").addEventListener("submit", async function (event) {
//     event.preventDefault();

//     const username = document.getElementById("username").value.trim();
//     const password = document.getElementById("password").value;
//     const loginmessage = document.getElementById("loginmessage");
//     const loginPopup = document.getElementById("loginPopup"); // ← 追加

//     try {
//         const res = await fetch("http://127.0.0.1:5000/api/login", {
//             method: "POST",
//             headers: { "Content-Type": "application/json" },
//             body: JSON.stringify({ username, password }),
//         });

//         if (res.ok) {
//             loginmessage.textContent = "ログイン成功！";
//             loginmessage.style.color = "#38a169";
//             loginPopup.style.display = "none";

//             // users.json からログインユーザーを取得
//             currentUser = findUserByUsername(username);
//             if (currentUser) {
//                 showRobotPopupForUser(currentUser);
//             } else {
//                 console.warn("users.json に該当ユーザーが見つかりません:", username);
//                 // 見つからない場合は、メッセージだけ出すなど
//                 const robotPopup = document.getElementById("robotPopup");
//                 const message = document.getElementById("message");
//                 message.textContent = "users.json にこのユーザーのロボット設定がありません。";
//                 message.style.color = "#e53e3e";
//                 robotPopup.style.display = "flex";
//             }

//             // appStart();
//         } else {
//             loginmessage.textContent = "ユーザー名またはパスワードが間違っています。";
//             loginmessage.style.color = "#e53e3e";
//         }
//     } catch (error) {
//         console.error("通信エラー:", error);
//         loginmessage.textContent = "通信エラーが発生しました。";
//         loginmessage.style.color = "#e53e3e";
//     }
// });

// // 👁 パスワードの表示／非表示切り替え
// document.addEventListener("DOMContentLoaded", function () {
//     const togglePassword = document.getElementById("togglePassword");
//     const passwordInput = document.getElementById("password");

//     togglePassword.addEventListener("click", function () {
//         const type = passwordInput.getAttribute("type") === "password" ? "text" : "password";
//         passwordInput.setAttribute("type", type);

//         // アイコン切り替え（fa-eye ↔ fa-eye-slash）
//         this.innerHTML = type === "password" ? '<i class="fa-solid fa-eye"></i>' : '<i class="fa-solid fa-eye-slash"></i>';
//     });
// });

// document.getElementById("select-btn").addEventListener("click", function () {
//     const select = document.getElementById("robot-select");
//     const value = select.value;
//     const message = document.getElementById("message");
//     const robotPopup = document.getElementById("robotPopup");

//     if (value) {
//         selectedRobot = value; // グローバルに保存
//         message.textContent = `選択されたロボット: ${value}`;
//         message.style.color = "#38a169";

//         // ここでポップアップを閉じる
//         robotPopup.style.display = "none";

//         // ここから先はお好み：
//         // - 会話アプリを起動する
//         // - サーバにロボットIDを送る
//         //
//         // 例: サーバに送る場合
//         // fetch(`${SERVER_URL}/set_robot`, {
//         //     method: "POST",
//         //     headers: { "Content-Type": "application/json" },
//         //     body: JSON.stringify({ username: currentUser.username, robot_id: selectedRobot })
//         // });
//     } else {
//         message.textContent = "ロボットを選択してください。";
//         message.style.color = "#e53e3e";
//     }
// });

// function findUserByUsername(username) {
//     if (!validUsers) return null;
//     return validUsers.find((u) => u.username === username);
// }

// function showRobotPopupForUser(user) {
//     const robotPopup = document.getElementById("robotPopup");
//     const robotSelect = document.getElementById("robot-select");
//     const message = document.getElementById("message");

//     // いったん初期化
//     robotSelect.innerHTML = '<option value="">選択してください</option>';
//     message.textContent = "";

//     if (!user || !Array.isArray(user.robots)) {
//         message.textContent = "このユーザーに紐づくロボットが設定されていません。";
//         message.style.color = "#e53e3e";
//         robotPopup.style.display = "flex";
//         return;
//     }

//     // users.json にあるロボット情報を option に追加
//     user.robots.forEach((robot) => {
//         const opt = document.createElement("option");
//         opt.value = robot.id; // 内部で使うID
//         opt.textContent = robot.label || robot.id; // 表示名
//         robotSelect.appendChild(opt);
//     });

//     robotPopup.style.display = "flex";
// }
