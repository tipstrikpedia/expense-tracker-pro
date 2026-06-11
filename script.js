const form = document.getElementById("transactionForm");
const table = document.getElementById("transactionTable");

const typeInput = document.getElementById("type");
const titleInput = document.getElementById("title");
const amountInput = document.getElementById("amount");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");
const notesInput = document.getElementById("notes");

const formTitle = document.getElementById("formTitle");
const saveButton = document.getElementById("saveButton");
const cancelEditButton = document.getElementById("cancelEditButton");

const balanceAmount = document.getElementById("balanceAmount");
const incomeAmount = document.getElementById("incomeAmount");
const expenseAmount = document.getElementById("expenseAmount");
const transactionCount = document.getElementById("transactionCount");
const savingsRate = document.getElementById("savingsRate");
const topCategory = document.getElementById("topCategory");
const averageExpense = document.getElementById("averageExpense");
const barChart = document.getElementById("barChart");

const searchInput = document.getElementById("searchInput");
const typeFilter = document.getElementById("typeFilter");
const monthFilter = document.getElementById("monthFilter");
const exportButton = document.getElementById("exportButton");
const clearButton = document.getElementById("clearButton");
const sampleButton = document.getElementById("sampleButton");
const themeToggle = document.getElementById("themeToggle");

let transactions = JSON.parse(localStorage.getItem("expense-tracker-transactions")) || [];
let editingId = null;

function createId() {
  if (window.crypto && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function saveTransactions() {
  localStorage.setItem("expense-tracker-transactions", JSON.stringify(transactions));
}

function formatCurrency(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(value);
}

function formatMonth(value) {
  if (value === "all") return "All Months";

  const [year, month] = value.split("-");
  const date = new Date(Number(year), Number(month) - 1);

  return date.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric"
  });
}

function getFormData() {
  return {
    type: typeInput.value,
    title: titleInput.value.trim(),
    amount: Number(amountInput.value),
    category: categoryInput.value,
    date: dateInput.value,
    notes: notesInput.value.trim()
  };
}

function fillForm(transaction) {
  typeInput.value = transaction.type;
  titleInput.value = transaction.title;
  amountInput.value = transaction.amount;
  categoryInput.value = transaction.category;
  dateInput.value = transaction.date;
  notesInput.value = transaction.notes;
}

function resetForm() {
  editingId = null;
  form.reset();
  dateInput.value = new Date().toISOString().slice(0, 10);
  formTitle.textContent = "Add Transaction";
  saveButton.textContent = "Save Transaction";
  cancelEditButton.classList.add("hidden");
}

function getFilteredTransactions() {
  const keyword = searchInput.value.toLowerCase();
  const selectedType = typeFilter.value;
  const selectedMonth = monthFilter.value;

  return transactions.filter(transaction => {
    const monthKey = transaction.date.slice(0, 7);
    const matchesKeyword =
      transaction.title.toLowerCase().includes(keyword) ||
      transaction.category.toLowerCase().includes(keyword) ||
      transaction.notes.toLowerCase().includes(keyword);

    const matchesType = selectedType === "all" || transaction.type === selectedType;
    const matchesMonth = selectedMonth === "all" || monthKey === selectedMonth;

    return matchesKeyword && matchesType && matchesMonth;
  });
}

function updateMonthOptions() {
  const months = [...new Set(transactions.map(item => item.date.slice(0, 7)))].sort().reverse();
  const selected = monthFilter.value;

  monthFilter.innerHTML = `<option value="all">All Months</option>`;

  months.forEach(month => {
    const option = document.createElement("option");
    option.value = month;
    option.textContent = formatMonth(month);
    monthFilter.appendChild(option);
  });

  if (months.includes(selected)) {
    monthFilter.value = selected;
  }
}

function updateStats(filteredTransactions = getFilteredTransactions()) {
  const income = filteredTransactions
    .filter(item => item.type === "income")
    .reduce((sum, item) => sum + item.amount, 0);

  const expense = filteredTransactions
    .filter(item => item.type === "expense")
    .reduce((sum, item) => sum + item.amount, 0);

  const balance = income - expense;
  const rate = income > 0 ? Math.round((balance / income) * 100) : 0;
  const expenseTransactions = filteredTransactions.filter(item => item.type === "expense");
  const average = expenseTransactions.length ? expense / expenseTransactions.length : 0;

  const categoryTotals = expenseTransactions.reduce((acc, item) => {
    acc[item.category] = (acc[item.category] || 0) + item.amount;
    return acc;
  }, {});

  const highestCategory = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1])[0];

  balanceAmount.textContent = formatCurrency(balance);
  incomeAmount.textContent = formatCurrency(income);
  expenseAmount.textContent = formatCurrency(expense);
  transactionCount.textContent = filteredTransactions.length;
  savingsRate.textContent = `${rate}%`;
  averageExpense.textContent = formatCurrency(average);
  topCategory.textContent = highestCategory ? `${highestCategory[0]} (${formatCurrency(highestCategory[1])})` : "-";
}

function renderChart(filteredTransactions = getFilteredTransactions()) {
  const income = filteredTransactions
    .filter(item => item.type === "income")
    .reduce((sum, item) => sum + item.amount, 0);

  const expense = filteredTransactions
    .filter(item => item.type === "expense")
    .reduce((sum, item) => sum + item.amount, 0);

  const maxValue = Math.max(income, expense, 1);
  const incomeWidth = Math.max((income / maxValue) * 100, income > 0 ? 4 : 0);
  const expenseWidth = Math.max((expense / maxValue) * 100, expense > 0 ? 4 : 0);

  barChart.innerHTML = `
    <div class="chart-row">
      <span class="chart-label">Income</span>
      <div class="chart-track"><div class="chart-bar income" style="width: ${incomeWidth}%"></div></div>
      <span class="chart-value">${formatCurrency(income)}</span>
    </div>
    <div class="chart-row">
      <span class="chart-label">Expenses</span>
      <div class="chart-track"><div class="chart-bar expense" style="width: ${expenseWidth}%"></div></div>
      <span class="chart-value">${formatCurrency(expense)}</span>
    </div>
  `;
}

function renderTable() {
  const filteredTransactions = getFilteredTransactions().sort((a, b) => new Date(b.date) - new Date(a.date));
  table.innerHTML = "";

  if (filteredTransactions.length === 0) {
    table.innerHTML = `<tr><td colspan="7">No transactions found.</td></tr>`;
    updateStats(filteredTransactions);
    renderChart(filteredTransactions);
    return;
  }

  filteredTransactions.forEach(transaction => {
    const row = document.createElement("tr");
    const amountClass = transaction.type === "income" ? "amount-income" : "amount-expense";
    const amountPrefix = transaction.type === "income" ? "+" : "-";

    row.innerHTML = `
      <td>${transaction.date}</td>
      <td>${transaction.title}</td>
      <td>${transaction.category}</td>
      <td><span class="badge ${transaction.type}">${transaction.type}</span></td>
      <td class="${amountClass}">${amountPrefix}${formatCurrency(transaction.amount)}</td>
      <td>${transaction.notes || "-"}</td>
      <td>
        <div class="action-buttons">
          <button class="edit-btn" onclick="editTransaction('${transaction.id}')">Edit</button>
          <button class="delete-btn" onclick="deleteTransaction('${transaction.id}')">Delete</button>
        </div>
      </td>
    `;

    table.appendChild(row);
  });

  updateStats(filteredTransactions);
  renderChart(filteredTransactions);
}

function renderAll() {
  updateMonthOptions();
  renderTable();
}

function editTransaction(id) {
  const transaction = transactions.find(item => item.id === id);

  if (!transaction) return;

  editingId = id;
  fillForm(transaction);
  formTitle.textContent = "Edit Transaction";
  saveButton.textContent = "Update Transaction";
  cancelEditButton.classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function deleteTransaction(id) {
  const confirmed = confirm("Delete this transaction?");

  if (!confirmed) return;

  transactions = transactions.filter(item => item.id !== id);
  saveTransactions();
  renderAll();

  if (editingId === id) {
    resetForm();
  }
}

function exportCSV() {
  const filteredTransactions = getFilteredTransactions();

  if (filteredTransactions.length === 0) {
    alert("No transactions to export.");
    return;
  }

  const headers = ["Date", "Title", "Category", "Type", "Amount", "Notes"];
  const rows = filteredTransactions.map(item => [
    item.date,
    item.title,
    item.category,
    item.type,
    item.amount,
    item.notes
  ]);

  const csv = [headers, ...rows]
    .map(row => row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(","))
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "expense-tracker-transactions.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function clearAll() {
  if (transactions.length === 0) {
    alert("No transactions to clear.");
    return;
  }

  const confirmed = confirm("Clear all transactions? This action cannot be undone.");

  if (!confirmed) return;

  transactions = [];
  saveTransactions();
  resetForm();
  renderAll();
}

function loadSampleData() {
  const confirmed = transactions.length > 0
    ? confirm("Replace current transactions with sample data?")
    : true;

  if (!confirmed) return;

  transactions = [
    { id: createId(), type: "income", title: "Monthly Salary", amount: 4500000, category: "Salary", date: "2026-06-01", notes: "Main income" },
    { id: createId(), type: "income", title: "Freelance Project", amount: 850000, category: "Freelance", date: "2026-06-05", notes: "Small website task" },
    { id: createId(), type: "expense", title: "Food and Groceries", amount: 620000, category: "Food", date: "2026-06-07", notes: "Weekly groceries" },
    { id: createId(), type: "expense", title: "Internet Bill", amount: 250000, category: "Bills", date: "2026-06-10", notes: "Monthly internet" },
    { id: createId(), type: "expense", title: "Transport", amount: 180000, category: "Transport", date: "2026-06-11", notes: "Fuel and parking" },
    { id: createId(), type: "expense", title: "Online Course", amount: 300000, category: "Education", date: "2026-06-12", notes: "Learning investment" }
  ];

  saveTransactions();
  renderAll();
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem("expense-tracker-theme", theme);
  themeToggle.textContent = theme === "dark" ? "Light Mode" : "Dark Mode";
}

function loadTheme() {
  const savedTheme = localStorage.getItem("expense-tracker-theme") || "light";
  applyTheme(savedTheme);
}

form.addEventListener("submit", event => {
  event.preventDefault();
  const formData = getFormData();

  if (formData.amount <= 0) {
    alert("Amount must be greater than zero.");
    return;
  }

  if (editingId) {
    transactions = transactions.map(item => {
      if (item.id === editingId) {
        return { ...item, ...formData };
      }

      return item;
    });
  } else {
    transactions.push({
      id: createId(),
      ...formData
    });
  }

  saveTransactions();
  resetForm();
  renderAll();
});

cancelEditButton.addEventListener("click", resetForm);
searchInput.addEventListener("input", renderTable);
typeFilter.addEventListener("change", renderTable);
monthFilter.addEventListener("change", renderTable);
exportButton.addEventListener("click", exportCSV);
clearButton.addEventListener("click", clearAll);
sampleButton.addEventListener("click", loadSampleData);
themeToggle.addEventListener("click", () => {
  const currentTheme = document.documentElement.getAttribute("data-theme") || "light";
  applyTheme(currentTheme === "dark" ? "light" : "dark");
});

dateInput.value = new Date().toISOString().slice(0, 10);
transactions = transactions.map(item => ({ id: item.id || createId(), ...item }));
saveTransactions();
loadTheme();
renderAll();
