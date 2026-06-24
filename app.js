const examples = {
  payment: "客戶表示今天上午已經透過 ATM 完成繳款，但額度到現在還沒有恢復，導致無法繼續購物。交易編號 TXN-001，請協助確認。",
  refund: "客戶上週已向商家取消訂單，商家也說退款成功，但今天仍收到本期帳單與繳款提醒。訂單編號 ORDER-2088。",
  duplicate: "客戶反映同一筆商品好像被扣了兩次額度，手機收到兩封交易成功通知，金額都是 3,990 元。交易編號 TXN-091 與 TXN-092。"
};

const analyses = {
  payment: {
    title: "額度同步異常",
    priority: "高優先",
    category: "繳款／額度",
    team: "帳務與額度服務",
    summary: "客戶已完成繳款，但可用額度尚未恢復，已影響後續交易。需要確認繳款是否入帳，以及額度更新事件是否成功。",
    checklist: ["交易或帳戶識別碼", "繳款時間、金額與方式", "帳務系統的入帳狀態", "目前可用額度與帳戶狀態"],
    actions: ["先確認款項是否成功入帳", "若已入帳，檢查額度更新事件", "確認沒有其他逾期帳款", "修正後通知客服回覆客戶"]
  },
  refund: {
    title: "退款與帳單不同步",
    priority: "中優先",
    category: "退款／帳單",
    team: "帳務與退款營運",
    summary: "商家表示退款完成，但客戶仍收到帳單與繳款提醒，可能是退款資料尚未同步至帳務系統。",
    checklist: ["商家訂單與退款編號", "退款完成時間與金額", "退款 API 回傳狀態", "本期帳單與通知狀態"],
    actions: ["核對商家退款是否完成", "確認帳務系統是否收到退款事件", "處理期間暫停錯誤催繳通知", "更新帳單後通知客戶"]
  },
  duplicate: {
    title: "疑似重複交易",
    priority: "高優先",
    category: "交易／重複扣款",
    team: "支付工程與帳務",
    summary: "相同金額在短時間內出現兩筆交易，可能重複扣除客戶額度，需要優先確認兩筆交易的授權與請款狀態。",
    checklist: ["兩筆交易編號", "商家訂單編號", "交易建立時間", "授權、請款與退款狀態"],
    actions: ["比對兩筆交易是否屬於同一訂單", "確認第二筆是否已進入請款", "避免重複交易進入清算", "確認結果後回覆客戶"]
  }
};

let currentType = "payment";
let currentAnalysis = analyses.payment;

const input = document.querySelector("#caseInput");
const emptyResult = document.querySelector("#emptyResult");
const loadingResult = document.querySelector("#loadingResult");
const analysisResult = document.querySelector("#analysisResult");
const outputCard = document.querySelector("#outputCard");

document.querySelectorAll("[data-example]").forEach(button => {
  button.addEventListener("click", () => {
    input.value = examples[button.dataset.example];
    input.focus();
  });
});

function detectType(text) {
  if (/退款|取消訂單|帳單/.test(text)) return "refund";
  if (/重複|兩次|兩筆|扣了二次/.test(text)) return "duplicate";
  return "payment";
}

function renderAnalysis(data) {
  document.querySelector("#resultTitle").textContent = data.title;
  const priority = document.querySelector("#priority");
  priority.textContent = data.priority;
  const priorityLevel = data.priority.includes("高") ? "high" : data.priority.includes("中") ? "medium" : "low";
  priority.className = `priority ${priorityLevel}`;
  document.querySelector("#summary").textContent = data.summary;
  document.querySelector("#category").textContent = data.category;
  document.querySelector("#team").textContent = data.team;
  document.querySelector("#checklist").innerHTML = data.checklist.map(item => `<li>${item}</li>`).join("");
  document.querySelector("#actions").innerHTML = data.actions.map(item => `<li>${item}</li>`).join("");
}

document.querySelector("#analyzeButton").addEventListener("click", () => {
  const text = input.value.trim();
  if (!text) {
    input.focus();
    input.placeholder = "請先輸入一段客戶問題，再開始分析。";
    return;
  }

  currentType = detectType(text);
  currentAnalysis = analyses[currentType];
  emptyResult.style.display = "none";
  analysisResult.style.display = "none";
  loadingResult.style.display = "block";
  outputCard.classList.remove("visible");

  const loadingText = document.querySelector("#loadingText");
  loadingText.textContent = "辨識問題類型";
  setTimeout(() => loadingText.textContent = "整理待確認資訊", 450);
  setTimeout(() => {
    renderAnalysis(currentAnalysis);
    loadingResult.style.display = "none";
    analysisResult.style.display = "block";
  }, 900);
});

function makeReply() {
  return `您好，我們已收到您反映的問題，並已交由專責團隊確認。

目前案件分類為「${currentAnalysis.title}」。為了協助進一步查詢，客服人員將核對相關交易與帳務紀錄。

處理期間請先不要重複付款或操作相同交易。我們會在確認後主動通知您處理結果。

案件狀態：確認中
負責團隊：${currentAnalysis.team}

※ 此為 Agent 產生的草稿，需由客服確認後送出。`;
}

function makeTicket() {
  return `[${currentAnalysis.priority}] ${currentAnalysis.title}

問題摘要
${currentAnalysis.summary}

客戶原始描述
${input.value.trim()}

待確認資料
${currentAnalysis.checklist.map((item, index) => `${index + 1}. ${item}`).join("\n")}

建議處理
${currentAnalysis.actions.map((item, index) => `${index + 1}. ${item}`).join("\n")}

建議負責團隊：${currentAnalysis.team}

驗收條件
- 確認跨系統狀態一致
- 完成必要修正
- 留存處理結果供客服回覆`;
}

function showOutput(type) {
  const isReply = type === "reply";
  document.querySelector("#outputType").textContent = isReply ? "客服回覆草稿" : "開發 Issue 草稿";
  document.querySelector("#outputContent").textContent = isReply ? makeReply() : makeTicket();
  outputCard.classList.add("visible");
  outputCard.scrollIntoView({ behavior: "smooth", block: "center" });
}

document.querySelector("#replyButton").addEventListener("click", () => showOutput("reply"));
document.querySelector("#ticketButton").addEventListener("click", () => showOutput("ticket"));

document.querySelector("#copyButton").addEventListener("click", async () => {
  await navigator.clipboard.writeText(document.querySelector("#outputContent").textContent);
  const toast = document.querySelector("#toast");
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2200);
});
