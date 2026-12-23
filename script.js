
const $ = id => document.getElementById(id);

const STORAGE_KEY = "paisa-expenses-v1";
const TRACKING_START_KEY = "paisa-tracking-start-v1";

function getTrackingStartDate() {
    let startDate = localStorage.getItem(TRACKING_START_KEY);

    if (!startDate) {
        startDate = getToday();
        localStorage.setItem(TRACKING_START_KEY, startDate);
    }

    return startDate;
}

let expenses = [];
let currentFilter = "month";

const categoryIcons = {
    Food: "🍔",
    Travel: "🚗",
    Shopping: "🛍️",
    Bills: "📄",
    Health: "💊",
    Entertainment: "🎬",
    Education: "📚",
    Other: "📦"
};

// GET TODAY'S DATE
function getToday() {
    const now = new Date();

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

// CURRENCY FORMAT
function money(amount) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(Number(amount) || 0);
}

// DATE FORMAT
function formatDate(date) {
    if (!date) return "";

    const d = new Date(date + "T00:00:00");

    return d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

// SAFE HTML
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// LOAD SAVED DATA
function loadExpenses() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);

        if (saved) {
            const parsed = JSON.parse(saved);

            if (Array.isArray(parsed)) {
                expenses = parsed.filter(e =>
                    e &&
                    typeof e.title === "string" &&
                    Number.isFinite(Number(e.amount)) &&
                    e.date
                );
            }
        }
    } catch (error) {
        console.error("Could not load saved expenses:", error);
        expenses = [];
    }
}

// SAVE DATA
function saveExpenses() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
        return true;
    } catch (error) {
        console.error("Could not save expenses:", error);
        alert("Could not save data. Please check your browser storage.");
        return false;
    }
}

// TOTAL
function sum(list) {
    return list.reduce((total, expense) => {
        return total + Number(expense.amount || 0);
    }, 0);
}

// DASHBOARD
function updateDashboard() {
    const today = getToday();
    const currentMonth = today.slice(0, 7);

    const monthly = expenses.filter(e =>
        e.date.startsWith(currentMonth)
    );

    const daily = expenses.filter(e =>
        e.date === today
    );

    $("monthlyTotal").textContent = money(sum(monthly));
    $("todayTotal").textContent = money(sum(daily));
    $("allTimeTotal").textContent = money(sum(expenses));
    const trackingDate = new Date(getTrackingStartDate() + "T00:00:00");

$("trackingSince").textContent =
    "Tracking since: " +
    String(trackingDate.getDate()).padStart(2, "0") + "/" +
    String(trackingDate.getMonth() + 1).padStart(2, "0") + "/" +
    trackingDate.getFullYear();
}

// FILTER EXPENSES
function getFilteredExpenses() {
    let filtered = [...expenses];

    const today = getToday();
    const currentMonth = today.slice(0, 7);

    if (currentFilter === "month") {
        filtered = filtered.filter(e =>
            e.date.startsWith(currentMonth)
        );
    }

    if (currentFilter === "today") {
        filtered = filtered.filter(e =>
            e.date === today
        );
    }

    const category = $("filterCategory").value;

    if (category !== "all") {
        filtered = filtered.filter(e =>
            e.category === category
        );
    }

    return filtered.sort((a, b) =>
        b.date.localeCompare(a.date) ||
        Number(b.createdAt || 0) - Number(a.createdAt || 0)
    );
}

// SHOW EXPENSES
function renderExpenses() {
    const list = $("expenseList");
    const filtered = getFilteredExpenses();

    list.innerHTML = "";

    $("transactionCount").textContent = filtered.length;

    if (filtered.length === 0) {
        $("emptyState").style.display = "block";
        list.style.display = "none";
        return;
    }

    $("emptyState").style.display = "none";
    list.style.display = "flex";

    filtered.forEach(expense => {
        const item = document.createElement("div");
        item.className = "expense-item";

        item.innerHTML = `
            <div class="expense-left">
                <div class="expense-icon">
                    ${categoryIcons[expense.category] || "📦"}
                </div>

                <div class="expense-details">
                    <h4>${escapeHTML(expense.title)}</h4>
                    <p>
                        ${escapeHTML(expense.category)}
                        · ${formatDate(expense.date)}
                    </p>
                </div>
            </div>

            <div class="expense-right">
                <div class="expense-amount">
                    ${money(expense.amount)}
                </div>

                <button
                    class="delete-btn"
                    data-id="${escapeHTML(expense.id)}"
                    type="button"
                >
                    Delete
                </button>
            </div>
        `;

        list.appendChild(item);
    });
}

// REFRESH DISPLAY
function refreshApp() {
    updateDashboard();
    renderExpenses();
}

// ADD EXPENSE
$("expenseForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const title = $("title").value.trim();
    const amount = Number($("amount").value);
    const date = $("date").value;
    const category = $("category").value;
    const note = $("note").value.trim();

    if (!title || !Number.isFinite(amount) || amount <= 0 || !date) {
        alert("Please enter valid expense details.");
        return;
    }

    const expense = {
        id: (crypto.randomUUID
            ? crypto.randomUUID()
            : String(Date.now()) + Math.random().toString(16).slice(2)),
        title,
        amount,
        date,
        category,
        note,
        createdAt: Date.now()
    };

    expenses.push(expense);

    if (!saveExpenses()) {
        expenses.pop();
        return;
    }

    this.reset();

    // New expense date defaults to today again
    $("date").value = getToday();

    refreshApp();
});

// DELETE EXPENSE
$("expenseList").addEventListener("click", function(event) {
    const button = event.target.closest(".delete-btn");

    if (!button) return;

    const id = button.dataset.id;

    if (!confirm("Are you sure you want to delete this expense?")) {
        return;
    }

    const previousExpenses = [...expenses];

    expenses = expenses.filter(e =>
        String(e.id) !== String(id)
    );

    if (!saveExpenses()) {
        expenses = previousExpenses;
        return;
    }

    refreshApp();
});

// FILTER BUTTONS
document.querySelectorAll(".filter-btn").forEach(button => {
    button.addEventListener("click", function() {
        document.querySelectorAll(".filter-btn").forEach(btn => {
            btn.classList.remove("active");
        });

        this.classList.add("active");

        currentFilter = this.dataset.filter;

        renderExpenses();
    });
});

// CATEGORY FILTER
$("filterCategory").addEventListener("change", renderExpenses);


// ==================================
// SIMPLE PDF EXPORT
// ==================================

function generatePDF() {
    if (expenses.length === 0) {
        alert("No expenses available to export!");
        return;
    }

    const sorted = [...expenses].sort((a, b) =>
        b.date.localeCompare(a.date)
    );

    const total = sum(sorted);

    const rows = sorted.map((expense, index) => `
        <tr>
            <td>${index + 1}</td>
            <td>${escapeHTML(expense.title)}</td>
            <td>${escapeHTML(expense.category)}</td>
            <td>${formatDate(expense.date)}</td>
            <td class="amount">${money(expense.amount)}</td>
        </tr>
    `).join("");

    const generatedDate = new Date().toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "long",
        year: "numeric"
    });

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
        alert("Please allow pop-ups to download your PDF.");
        return;
    }

    const report = `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <title>Paisa Expense Report</title>

        <style>
            * {
                box-sizing: border-box;
            }

            body {
                font-family: Arial, sans-serif;
                color: #222;
                background: white;
                margin: 0;
                padding: 35px;
                font-size: 12px;
            }

            h1 {
                font-size: 25px;
                margin: 0 0 6px;
                color: #111;
            }

            .subtitle {
                color: #666;
                font-size: 12px;
            }

            .date {
                margin-top: 22px;
                color: #555;
            }

            .summary {
                margin: 25px 0;
                padding: 15px 0;
                border-top: 1px solid #ccc;
                border-bottom: 1px solid #ccc;
                display: flex;
                justify-content: space-between;
            }

            .summary-item p {
                color: #666;
                margin: 0 0 7px;
            }

            .summary-item h2 {
                font-size: 19px;
                margin: 0;
            }

            h3 {
                font-size: 15px;
                margin: 25px 0 12px;
            }

            table {
                width: 100%;
                border-collapse: collapse;
            }

            th {
                text-align: left;
                padding: 11px 8px;
                border-top: 1px solid #333;
                border-bottom: 1px solid #333;
                font-size: 11px;
            }

            td {
                padding: 11px 8px;
                border-bottom: 1px solid #ddd;
                vertical-align: top;
            }

            .amount {
                text-align: right;
                white-space: nowrap;
            }

            th:last-child {
                text-align: right;
            }

            tfoot td {
                font-weight: bold;
                border-top: 1px solid #333;
                border-bottom: 1px solid #333;
            }

            .footer {
                margin-top: 30px;
                padding-top: 12px;
                border-top: 1px solid #ddd;
                color: #777;
                font-size: 10px;
                text-align: center;
            }

            @page {
                size: A4;
                margin: 15mm;
            }

            @media print {
                body {
                    padding: 0;
                }

                tr {
                    page-break-inside: avoid;
                }
            }
        </style>
    </head>

    <body>
        <h1>PAISA</h1>
        <div class="subtitle">Personal Expense Report</div>

        <div class="date">
            Generated on: ${generatedDate}
        </div>

        <div class="summary">
            <div class="summary-item">
                <p>Total Expenses</p>
                <h2>${money(total)}</h2>
            </div>

            <div class="summary-item">
                <p>Total Transactions</p>
                <h2>${sorted.length}</h2>
            </div>
        </div>

        <h3>Expense Details</h3>

        <table>
            <thead>
                <tr>
                    <th>Sr.</th>
                    <th>Expense Name</th>
                    <th>Category</th>
                    <th>Date</th>
                    <th>Amount</th>
                </tr>
            </thead>

            <tbody>
                ${rows}
            </tbody>

            <tfoot>
                <tr>
                    <td colspan="4">Grand Total</td>
                    <td class="amount">${money(total)}</td>
                </tr>
            </tfoot>
        </table>

        <div class="footer">
            PAISA - Personal Expense Tracker
        </div>

        <script>
            window.onload = function() {
                setTimeout(function() {
                    window.print();
                }, 500);
            };
        <\/script>
    </body>
    </html>
    `;

    printWindow.document.open();
    printWindow.document.write(report);
    printWindow.document.close();
}

// PDF BUTTON
$("exportBtn").addEventListener("click", generatePDF);


// ==================================
// INITIALIZE APP
// ==================================

// Load saved expenses before displaying anything
loadExpenses();

// Always show today's date in the new expense form
$("date").value = getToday();

// Display saved data
refreshApp();
