// Wisdom Expense Tracker — Core Controller

// --- Constants & Color Themes ---
const CATEGORY_COLORS = {
    // Expense
    "Food & Dining": "#f43f5e",
    "Shopping": "#8b5cf6",
    "Transportation": "#06b6d4",
    "Housing & Bills": "#f59e0b",
    "Entertainment": "#ec4899",
    // Income
    "Salary": "#10b981",
    "Investments": "#3b82f6",
    // Common
    "Other": "#64748b"
};

const CATEGORY_ICONS = {
    "Food & Dining": "restaurant",
    "Shopping": "local_mall",
    "Transportation": "directions_car",
    "Housing & Bills": "home",
    "Entertainment": "confirmation_number",
    "Salary": "payments",
    "Investments": "show_chart",
    "Other": "widgets"
};

const DEFAULT_MOCK_DATA = [
    { id: "tx-1", title: "Salary Bonus", amount: 65000.00, type: "income", category: "Salary", date: "2026-05-01" },
    { id: "tx-2", title: "Apartment Rent", amount: 12000.00, type: "expense", category: "Housing & Bills", date: "2026-05-02" },
    { id: "tx-3", title: "Weekly Groceries", amount: 2450.00, type: "expense", category: "Food & Dining", date: "2026-05-05" },
    { id: "tx-4", title: "Smart Watch Purchase", amount: 4999.00, type: "expense", category: "Shopping", date: "2026-05-10" },
    { id: "tx-5", title: "Monthly Metro Pass", amount: 1500.00, type: "expense", category: "Transportation", date: "2026-05-12" },
    { id: "tx-6", title: "Netflix Subscription", amount: 649.00, type: "expense", category: "Entertainment", date: "2026-05-15" },
    { id: "tx-7", title: "Freelance Work", amount: 8500.00, type: "income", category: "Investments", date: "2026-05-18" },
    { id: "tx-8", title: "Fine Dining Restaurant", amount: 3200.00, type: "expense", category: "Food & Dining", date: "2026-05-20" }
];

// --- App State ---
let state = {
    budget: 25000.00,
    transactions: [],
    activeTab: "history", // "history" or "add"
    activeChip: ""
};

// --- DOM References ---
const dom = {
    totalBalance: document.getElementById("total-balance"),
    totalIncome: document.getElementById("total-income"),
    totalExpense: document.getElementById("total-expense"),
    
    // Budget Element Nodes
    budgetPercentage: document.getElementById("budget-percentage"),
    budgetProgressRing: document.getElementById("budget-progress-ring"),
    budgetLimitVal: document.getElementById("budget-limit-val"),
    budgetRemainingVal: document.getElementById("budget-remaining-val"),
    budgetAlertBox: document.getElementById("budget-alert-box"),
    
    // Tab Elements
    tabHistory: document.getElementById("tab-history"),
    tabAdd: document.getElementById("tab-add"),
    contentHistory: document.getElementById("content-history"),
    contentAdd: document.getElementById("content-add"),
    
    // History Panel Nodes
    searchInput: document.getElementById("search-input"),
    categoryFilter: document.getElementById("category-filter"),
    transactionsList: document.getElementById("transactions-list"),
    emptyState: document.getElementById("empty-state"),
    
    // Add Form Nodes
    transactionForm: document.getElementById("transaction-form"),
    typeSelectorExpense: document.querySelector('.type-option.expense input'),
    typeSelectorIncome: document.querySelector('.type-option.income input'),
    inputTitle: document.getElementById("input-title"),
    inputAmount: document.getElementById("input-amount"),
    inputDate: document.getElementById("input-date"),
    categoryChipsContainer: document.getElementById("category-chips-container"),
    
    // Modal Nodes
    budgetModal: document.getElementById("budget-modal"),
    editBudgetBtn: document.getElementById("edit-budget-btn"),
    closeBudgetModal: document.getElementById("close-budget-modal"),
    cancelBudgetBtn: document.getElementById("cancel-budget-btn"),
    saveBudgetBtn: document.getElementById("save-budget-btn"),
    inputBudget: document.getElementById("input-budget"),
    
    // Utility Headers
    currentDateBadge: document.getElementById("current-date-badge"),
    clearAllBtn: document.getElementById("clear-all-btn"),
    exportDataBtn: document.getElementById("export-data-btn")
};

// --- Initialization ---
document.addEventListener("DOMContentLoaded", () => {
    initApp();
    setupEventListeners();
});

function initApp() {
    // Set Header Date
    const today = new Date();
    dom.currentDateBadge.innerText = today.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    
    // Set Form Date Default to Today
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    dom.inputDate.value = `${year}-${month}-${day}`;
    
    // Load from Local Storage
    const savedBudget = localStorage.getItem("wisdom_budget");
    if (savedBudget) {
        state.budget = parseFloat(savedBudget);
    }
    
    const savedTransactions = localStorage.getItem("wisdom_transactions");
    if (savedTransactions) {
        state.transactions = JSON.parse(savedTransactions);
    } else {
        // Populate mock data on first load
        state.transactions = [...DEFAULT_MOCK_DATA];
        saveStateToStorage();
    }
    
    // Populate Category Chips (default expense)
    renderCategoryChips("expense");
    
    // Render Dashboard
    updateDashboard();
}

// --- Local Storage Sync ---
function saveStateToStorage() {
    localStorage.setItem("wisdom_budget", state.budget.toString());
    localStorage.setItem("wisdom_transactions", JSON.stringify(state.transactions));
}

// --- Dashboard Render Logic ---
function updateDashboard() {
    // Calculate sums
    let incomeSum = 0;
    let expenseSum = 0;
    
    state.transactions.forEach(tx => {
        if (tx.type === "income") {
            incomeSum += tx.amount;
        } else {
            expenseSum += tx.amount;
        }
    });
    
    const netBalance = incomeSum - expenseSum;
    
    // Render Summary Figures
    dom.totalBalance.innerText = formatCurrency(netBalance);
    dom.totalIncome.innerText = formatCurrency(incomeSum);
    dom.totalExpense.innerText = formatCurrency(expenseSum);
    
    // Add negative color weight if net balance is negative
    if (netBalance < 0) {
        dom.totalBalance.style.background = "linear-gradient(135deg, #f43f5e 40%, #e11d48 100%)";
        dom.totalBalance.style.webkitBackgroundClip = "text";
    } else {
        dom.totalBalance.style.background = "linear-gradient(135deg, #ffffff 60%, #cbd5e1 100%)";
        dom.totalBalance.style.webkitBackgroundClip = "text";
    }
    
    // Render Budget Progress Circle & Ring
    renderBudgetSection(expenseSum);
    
    // Render Chart Analytics
    renderCategoriesChart();
    
    // Render Feed List
    renderTransactionsList();
}

function renderBudgetSection(totalExpenses) {
    dom.budgetLimitVal.innerText = formatCurrency(state.budget);
    
    const remaining = state.budget - totalExpenses;
    dom.budgetRemainingVal.innerText = formatCurrency(remaining);
    
    if (remaining < 0) {
        dom.budgetRemainingVal.classList.add("warning-text");
    } else {
        dom.budgetRemainingVal.classList.remove("warning-text");
    }
    
    // Calculate Percentage
    let usedPercent = Math.min(Math.round((totalExpenses / state.budget) * 100), 999);
    if (isNaN(usedPercent)) usedPercent = 0;
    
    dom.budgetPercentage.innerText = `${usedPercent}%`;
    
    // SVG stroke calculations (radius = 50, circumference ≈ 314.16)
    const circumference = 2 * Math.PI * 50;
    const limitFactor = Math.min(totalExpenses / state.budget, 1.0);
    const strokeDashOffset = circumference - (limitFactor * circumference);
    
    dom.budgetProgressRing.style.strokeDasharray = `${circumference} ${circumference}`;
    dom.budgetProgressRing.style.strokeDashoffset = strokeDashOffset;
    
    // Progress Ring color transition dynamically
    if (usedPercent >= 90) {
        dom.budgetProgressRing.setAttribute("stroke", "url(#warning-gradient)");
        dom.budgetAlertBox.style.display = "block";
    } else {
        dom.budgetProgressRing.setAttribute("stroke", "url(#purple-gradient)");
        dom.budgetAlertBox.style.display = "none";
    }
}

// --- Dynamic SVG Doughnut Chart Builder ---
function renderCategoriesChart() {
    const chartSvg = document.getElementById("categories-chart");
    const legendContainer = document.getElementById("chart-legend");
    const topCategoryNameEl = document.getElementById("top-category-name");
    
    // Clear SVG and Legend
    chartSvg.innerHTML = "";
    legendContainer.innerHTML = "";
    
    // Calculate aggregate expenses by category
    const categoryTotals = {};
    let totalExpenseSum = 0;
    
    state.transactions.forEach(tx => {
        if (tx.type === "expense") {
            categoryTotals[tx.category] = (categoryTotals[tx.category] || 0) + tx.amount;
            totalExpenseSum += tx.amount;
        }
    });
    
    const sortedCategories = Object.keys(categoryTotals).map(cat => ({
        name: cat,
        amount: categoryTotals[cat],
        percent: totalExpenseSum > 0 ? Math.round((categoryTotals[cat] / totalExpenseSum) * 100) : 0
    })).sort((a, b) => b.amount - a.amount);
    
    // Update Top Category Display
    if (sortedCategories.length > 0) {
        topCategoryNameEl.innerText = sortedCategories[0].name;
    } else {
        topCategoryNameEl.innerText = "None";
    }
    
    if (totalExpenseSum === 0) {
        // Render fallback stroke
        chartSvg.innerHTML = `
            <circle cx="100" cy="100" r="70" fill="transparent" stroke="rgba(255, 255, 255, 0.05)" stroke-width="20" />
        `;
        legendContainer.innerHTML = `<div class="empty-state" style="padding: 1rem 0;"><p style="font-size:0.8rem; color:var(--text-dim);">No expenses recorded yet</p></div>`;
        return;
    }
    
    // Render Concentric Layer Circle Arcs
    const radius = 70;
    const circumference = 2 * Math.PI * radius;
    let accumulatedOffset = 0;
    
    // We add dynamic circular arcs to SVG
    sortedCategories.forEach((catData, idx) => {
        const strokeColor = CATEGORY_COLORS[catData.name] || CATEGORY_COLORS["Other"];
        const arcPercent = catData.amount / totalExpenseSum;
        const arcLength = arcPercent * circumference;
        const arcOffset = circumference - arcLength + accumulatedOffset;
        
        // Add a beautiful SVG circle with specific stroke dashboards
        const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        circle.setAttribute("class", "chart-arc");
        circle.setAttribute("cx", "100");
        circle.setAttribute("cy", "100");
        circle.setAttribute("r", radius.toString());
        circle.setAttribute("fill", "transparent");
        circle.setAttribute("stroke", strokeColor);
        circle.setAttribute("stroke-width", "16");
        circle.setAttribute("stroke-dasharray", `${circumference} ${circumference}`);
        circle.setAttribute("stroke-dashoffset", arcOffset.toString());
        
        // Rotate arc to start at top center (or offset accumulate)
        // Transform origin must be center
        circle.style.transform = "rotate(-90deg)";
        circle.style.transformOrigin = "50% 50%";
        circle.style.filter = `drop-shadow(0 0 4px ${strokeColor}44)`;
        
        chartSvg.appendChild(circle);
        accumulatedOffset -= arcLength;
        
        // Add legend element to sidebar list
        const legendItem = document.createElement("div");
        legendItem.className = "legend-item";
        legendItem.innerHTML = `
            <div class="legend-key">
                <span class="legend-dot" style="background-color: ${strokeColor}; color: ${strokeColor};"></span>
                <span class="legend-category">${catData.name}</span>
            </div>
            <div class="legend-values">
                <span class="legend-amount">${formatCurrency(catData.amount)}</span>
                <span class="legend-percent">${catData.percent}%</span>
            </div>
        `;
        legendContainer.appendChild(legendItem);
    });
}

// --- Render Feed Logs ---
function renderTransactionsList() {
    const listContainer = dom.transactionsList;
    listContainer.innerHTML = "";
    
    const filterQuery = dom.searchInput.value.toLowerCase().trim();
    const activeCategoryFilter = dom.categoryFilter.value;
    
    // Sort transactions date descending, then id descending
    const filteredTx = state.transactions.filter(tx => {
        const matchesSearch = tx.title.toLowerCase().includes(filterQuery) || 
                              tx.category.toLowerCase().includes(filterQuery) ||
                              tx.amount.toString().includes(filterQuery);
        
        const matchesCategory = activeCategoryFilter === "all" || tx.category === activeCategoryFilter;
        
        return matchesSearch && matchesCategory;
    }).sort((a, b) => new Date(b.date) - new Date(a.date));
    
    if (filteredTx.length === 0) {
        dom.emptyState.style.display = "flex";
        listContainer.style.display = "none";
        return;
    }
    
    dom.emptyState.style.display = "none";
    listContainer.style.display = "flex";
    
    filteredTx.forEach(tx => {
        const item = document.createElement("div");
        item.className = "tx-item";
        
        const catClass = tx.type === "income" ? "cat-income" : `cat-${getCategoryClass(tx.category)}`;
        const iconName = CATEGORY_ICONS[tx.category] || "widgets";
        const sign = tx.type === "income" ? "+" : "−";
        const amtClass = tx.type === "income" ? "text-emerald" : "text-rose";
        
        item.innerHTML = `
            <div class="tx-details">
                <div class="tx-category-icon ${catClass}">
                    <span class="material-icons-round">${iconName}</span>
                </div>
                <div class="tx-meta">
                    <span class="tx-title">${tx.title}</span>
                    <span class="tx-sub">${formatDisplayDate(tx.date)} • ${tx.category}</span>
                </div>
            </div>
            <div class="tx-actions">
                <span class="tx-amount ${amtClass}">${sign}${formatCurrency(tx.amount, false)}</span>
                <button class="tx-delete-btn" title="Delete Transaction" onclick="handleDeleteTransaction('${tx.id}')">
                    <span class="material-icons-round">delete</span>
                </button>
            </div>
        `;
        
        listContainer.appendChild(item);
    });
}

// Helper category class styling matcher
function getCategoryClass(category) {
    switch (category) {
        case "Food & Dining": return "food";
        case "Shopping": return "shop";
        case "Transportation": return "travel";
        case "Housing & Bills": return "bills";
        default: return "other";
    }
}

// --- Render Quick Selection Category Chips ---
function renderCategoryChips(type) {
    const container = dom.categoryChipsContainer;
    container.innerHTML = "";
    
    const categories = type === "expense" 
        ? ["Food & Dining", "Shopping", "Transportation", "Housing & Bills", "Entertainment", "Other"]
        : ["Salary", "Investments", "Other"];
        
    categories.forEach((cat, idx) => {
        const chip = document.createElement("div");
        chip.className = `chip ${idx === 0 ? "active" : ""}`;
        chip.innerText = cat;
        
        if (idx === 0) {
            state.activeChip = cat;
        }
        
        chip.addEventListener("click", () => {
            document.querySelectorAll(".category-chips .chip").forEach(c => c.classList.remove("active"));
            chip.classList.add("active");
            state.activeChip = cat;
            clearInputError("category");
        });
        
        container.appendChild(chip);
    });
}

// --- Form Submissions & Input Handling ---
function setupEventListeners() {
    // 1. Panel Tab Navigation Controls
    dom.tabHistory.addEventListener("click", () => switchTab("history"));
    dom.tabAdd.addEventListener("click", () => switchTab("add"));
    
    // 2. Transaction Type Switchers
    dom.typeSelectorExpense.addEventListener("change", () => {
        renderCategoryChips("expense");
    });
    
    dom.typeSelectorIncome.addEventListener("change", () => {
        renderCategoryChips("income");
    });
    
    // 3. Search and Category Filter triggers
    dom.searchInput.addEventListener("input", () => {
        renderTransactionsList();
    });
    
    dom.categoryFilter.addEventListener("change", () => {
        renderTransactionsList();
    });
    
    // 4. Modal Triggers
    dom.editBudgetBtn.addEventListener("click", () => openBudgetModal());
    dom.closeBudgetModal.addEventListener("click", () => closeBudgetModal());
    dom.cancelBudgetBtn.addEventListener("click", () => closeBudgetModal());
    dom.saveBudgetBtn.addEventListener("click", () => handleSaveBudget());
    
    // Close modal on background click
    dom.budgetModal.addEventListener("click", (e) => {
        if (e.target === dom.budgetModal) closeBudgetModal();
    });
    
    // 5. Submit Form Trigger
    dom.transactionForm.addEventListener("submit", (e) => {
        e.preventDefault();
        handleFormSubmit();
    });
    
    // 6. Header Action Triggers
    dom.clearAllBtn.addEventListener("click", () => handleClearAll());
    dom.exportDataBtn.addEventListener("click", () => handleExportCSV());
    
    // Remove individual focus/blur validation errors triggers
    dom.inputTitle.addEventListener("input", () => clearInputError("title"));
    dom.inputAmount.addEventListener("input", () => clearInputError("amount"));
    dom.inputDate.addEventListener("input", () => clearInputError("date"));
}

function switchTab(tab) {
    state.activeTab = tab;
    
    if (tab === "history") {
        dom.tabHistory.classList.add("active");
        dom.tabAdd.classList.remove("active");
        dom.contentHistory.classList.add("active");
        dom.contentAdd.classList.remove("active");
    } else {
        dom.tabHistory.classList.remove("active");
        dom.tabAdd.classList.add("active");
        dom.contentHistory.classList.remove("active");
        dom.contentAdd.classList.add("active");
    }
}

function openBudgetModal() {
    dom.inputBudget.value = state.budget;
    dom.budgetModal.classList.add("active");
    clearInputError("budget");
}

function closeBudgetModal() {
    dom.budgetModal.classList.remove("active");
}

function handleSaveBudget() {
    const budgetVal = dom.inputBudget.value;
    const amount = parseFloat(budgetVal);
    
    if (isNaN(amount) || amount <= 0) {
        showInputError("budget");
        return;
    }
    
    state.budget = amount;
    saveStateToStorage();
    updateDashboard();
    closeBudgetModal();
}

function handleFormSubmit() {
    const titleVal = dom.inputTitle.value.trim();
    const amountVal = parseFloat(dom.inputAmount.value);
    const dateVal = dom.inputDate.value;
    const typeVal = document.querySelector('input[name="transaction-type"]:checked').value;
    const categoryVal = state.activeChip;
    
    let hasError = false;
    
    if (!titleVal) {
        showInputError("title");
        hasError = true;
    }
    if (isNaN(amountVal) || amountVal <= 0) {
        showInputError("amount");
        hasError = true;
    }
    if (!dateVal) {
        showInputError("date");
        hasError = true;
    }
    if (!categoryVal) {
        showInputError("category");
        hasError = true;
    }
    
    if (hasError) return;
    
    // Add transaction to state
    const newTx = {
        id: "tx-" + Date.now(),
        title: titleVal,
        amount: amountVal,
        type: typeVal,
        category: categoryVal,
        date: dateVal
    };
    
    state.transactions.push(newTx);
    saveStateToStorage();
    updateDashboard();
    
    // Clear inputs and switch back to list
    dom.inputTitle.value = "";
    dom.inputAmount.value = "";
    
    // Set Date back to Today
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    dom.inputDate.value = `${year}-${month}-${day}`;
    
    switchTab("history");
}

// Delete transaction globally
window.handleDeleteTransaction = function(id) {
    if (confirm("Are you sure you want to delete this transaction?")) {
        state.transactions = state.transactions.filter(t => t.id !== id);
        saveStateToStorage();
        updateDashboard();
    }
};

function handleClearAll() {
    if (confirm("Warning! This will permanently delete ALL transactions and reset budget. Do you want to continue?")) {
        state.transactions = [];
        state.budget = 25000.00;
        saveStateToStorage();
        updateDashboard();
    }
}

// --- CSV Export Helper ---
function handleExportCSV() {
    if (state.transactions.length === 0) {
        alert("No transaction logs to export!");
        return;
    }
    
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "ID,Description,Amount,Type,Category,Date\r\n";
    
    state.transactions.forEach(t => {
        const desc = t.title.replace(/"/g, '""'); // Escape double quotes
        csvContent += `"${t.id}","${desc}",${t.amount},"${t.type}","${t.category}","${t.date}"\r\n`;
    });
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `wisdom_transactions_export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// --- Error Highlighters ---
function showInputError(field) {
    if (field === "budget") {
        document.getElementById("error-budget").style.display = "block";
        dom.inputBudget.closest(".form-group").classList.add("invalid");
    } else {
        document.getElementById(`error-${field}`).style.display = "block";
        const inputEl = document.getElementById(`input-${field}`) || document.getElementById(`${field}-chips-container`);
        inputEl.closest(".form-group").classList.add("invalid");
    }
}

function clearInputError(field) {
    if (field === "budget") {
        document.getElementById("error-budget").style.display = "none";
        dom.inputBudget.closest(".form-group").classList.remove("invalid");
    } else {
        const errEl = document.getElementById(`error-${field}`);
        if (errEl) errEl.style.display = "none";
        
        const inputEl = document.getElementById(`input-${field}`) || document.getElementById(`${field}-chips-container`);
        if (inputEl) inputEl.closest(".form-group").classList.remove("invalid");
    }
}

// --- Formatter Utilities ---
function formatCurrency(amount, includeSymbol = true) {
    const formatted = new Intl.NumberFormat('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(Math.abs(amount));
    
    const prefix = amount < 0 ? "-" : "";
    
    return includeSymbol ? `${prefix}₹${formatted}` : formatted;
}

function formatDisplayDate(dateStr) {
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    const dateObj = new Date(parts[0], parts[1] - 1, parts[2]);
    return dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
