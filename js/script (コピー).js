// 2秒ごとに表示する画像のリスト
const slideImages = ["1_nagara.png", "2_hansoku.gif", "3_gosoku.png", "4_herumet.gif", "5_herumet.gif", "6_tentou.gif", "7_kasa.png", "8_manar.png"];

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

// ------------------------------
// 状態管理
// ------------------------------
let currentUser = null;
let selectedRobot = null;

let currentIndex = 0; // 次に表示する画像のインデックス
let isPlaying = false;
let slideTimerId = null;

// ダブルクリック検出用
let lastHeaderClickTime = 0;
let longPressTimer = null;

// DOM要素参照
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

// ------------------------------
// 初期化
// ------------------------------
document.addEventListener("DOMContentLoaded", () => {
    setupClock();
    setupLogin();
    setupRobotSelection();
    setupStartupFlow();
    setupPasswordToggle();
    setupControlPanelTrigger();
    initFirstImage();
    initServerText();
});

// ------------------------------
// 時刻表示
// ------------------------------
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

// ------------------------------
// 最初の画像表示・説明文
// ------------------------------
function initFirstImage() {
    if (!mainImage) return;
    // 初期表示の画像は適宜変更可能
    mainImage.src = IMAGE_BASE_PATH + slideImages[0];
    currentIndex = 1; // 次に表示するのは2枚目
}

function initServerText() {
    if (!serverText) return;
    const text = "ログイン → ロボット選択 → 「開始」ボタンで\n" + "自転車マナー啓発スライドが2秒ごとに表示されます。";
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

// ------------------------------
// ログイン処理（ベタ書き）
// ------------------------------
function setupLogin() {
    if (!loginPopup || !loginForm) return;

    // 初期表示でログインポップアップを出す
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

// ------------------------------
// ロボット選択
// ------------------------------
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
            // ロボット選択後に起動確認ポップアップ表示
            if (startupPopup) {
                startupPopup.style.display = "flex";
            }
        }, 600);
    });
}

function openRobotPopup() {
    if (!robotPopup || !robotSelect || !currentUser) return;

    // select を初期化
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

// ------------------------------
// 起動確認ポップアップ → 開始ボタン
// ------------------------------
function setupStartupFlow() {
    if (!startupPopup || !startupBtn) return;

    // 「開始」ボタン
    startupBtn.addEventListener("click", () => {
        if (!selectedRobot) {
            alert("先にロボットを選択してください。");
            return;
        }
        startupPopup.style.display = "none";
        startSlideshow();
        updateToggleButtonFromState(); // ★これを追加
    });

    // // 「設定」は今はダミー動作（必要に応じて実装）
    // if (settingBtn) {
    //     settingBtn.addEventListener("click", () => {
    //         alert("設定画面は現在準備中です。");
    //     });
    // }
}

// ------------------------------
// 画像スライドショー
// ------------------------------
function showNextImage() {
    if (!mainImage) return;

    mainImage.src = IMAGE_BASE_PATH + slideImages[currentIndex];

    currentIndex = (currentIndex + 1) % slideImages.length;

    slideTimerId = setTimeout(() => {
        if (isPlaying) {
            showNextImage();
        }
    }, 5000); // 2秒ごと
}

function startSlideshow() {
    if (isPlaying) return;
    isPlaying = true;

    if (slideTimerId) {
        clearTimeout(slideTimerId);
        slideTimerId = null;
    }

    showNextImage();
}

function stopSlideshow() {
    if (!isPlaying) return;
    isPlaying = false;

    if (slideTimerId) {
        clearTimeout(slideTimerId);
        slideTimerId = null;
    }
}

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

// ------------------------------
// コントロールパネル（開閉トリガー）
// ------------------------------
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

    // 長押しで開く（マウス）
    header.addEventListener("mousedown", () => {
        longPressTimer = setTimeout(openControlPanel, 1000);
    });
    header.addEventListener("mouseup", () => {
        if (longPressTimer) clearTimeout(longPressTimer);
    });
    header.addEventListener("mouseleave", () => {
        if (longPressTimer) clearTimeout(longPressTimer);
    });

    // 長押しで開く（タッチ）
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

    // オーバーレイクリックで閉じる
    controlPanelOverlay.addEventListener("click", (e) => {
        if (e.target === controlPanelOverlay) {
            closeControlPanel();
        }
    });
}

// HTMLの onclick から呼ばれる関数（グローバルにしておく）
function openControlPanel() {
    if (!controlPanelOverlay) return;
    controlPanelOverlay.style.display = "flex";
}

function closeControlPanel() {
    if (!controlPanelOverlay) return;
    controlPanelOverlay.style.display = "none";
}

// ------------------------------
// コントロールパネルのボタンから呼ばれる処理
// ------------------------------
function toggleApp() {
    // 再生中なら停止、停止中なら開始（停止位置から再開）
    if (!selectedRobot) {
        alert("先にログインとロボット選択をしてください。");
        return;
    }

    const mainContent = document.getElementById("mainContent");

    if (isPlaying) {
        // 停止
        stopSlideshow();
        if (mainContent) mainContent.classList.add("app-disabled");
    } else {
        // 開始
        startSlideshow();
        if (mainContent) mainContent.classList.remove("app-disabled");
    }

    // ボタン表示を現在の状態に合わせる
    updateToggleButtonFromState();

    // コントロールパネルを閉じる
    closeControlPanel();
}

// いまはダミー動作（必要になったらAPI呼び出しなどを実装）
function homePose() {
    alert("WEB版ではホームポジションへの移動は行いません。");
}

function initPose() {
    alert("WEB版では現在地設定は行いません。");
}

// グローバルに公開（HTMLの onclick から参照される）
window.closeControlPanel = closeControlPanel;
window.toggleApp = toggleApp;
window.homePose = homePose;
window.initPose = initPose;

// ------------------------------
// パスワードの目アイコン
// ------------------------------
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
//             await sleep(2000);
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
