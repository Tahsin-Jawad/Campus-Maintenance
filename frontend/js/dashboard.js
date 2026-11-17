
const token = sessionStorage.getItem("campuscare_token");

let currentUser;

try {
    currentUser = JSON.parse(
        sessionStorage.getItem("campuscare_user") || "null"
    );
} catch {
    currentUser = null;
}

if (!token || !currentUser) {
    window.location.href = "index.html";
}

const role = currentUser?.role;

const recordsContainer = document.getElementById("recordsContainer");
const feedbackSection = document.getElementById("feedbackSection");
const feedbackContainer = document.getElementById("feedbackContainer");

const studentFormSection = document.getElementById("studentFormSection");
const workArea = document.getElementById("workArea");
const overviewSection = document.getElementById("overview");

const staffManagementSection = document.getElementById("staffManagementSection");
const staffListContainer = document.getElementById("staffListContainer");
const staffNavLink = document.getElementById("staffNavLink");

const overviewNavLink = document.querySelector(
    '.sidebar nav a[href="#overview"]'
);

const workNavLink = document.querySelector(
    '.sidebar nav a[href="#workArea"]'
);

let allComplaints = [];
let staffMembers = [];
let allFeedback = [];


// SHOW STAFF MENU FOR ADMIN
if (role === "Admin") {
    staffNavLink?.classList.remove("hidden");
}


// NAVIGATION HELPERS
function setActiveNav(activeLink) {
    document.querySelectorAll(".sidebar .nav-link").forEach(link => {
        link.classList.remove("active");
    });

    activeLink?.classList.add("active");
}

function hideStaffManagement() {
    staffManagementSection?.classList.add("hidden");
}

function showWorkArea() {
    workArea?.classList.remove("hidden");
    hideStaffManagement();
}

function showStaffManagement() {
    if (role !== "Admin") return;

    workArea?.classList.add("hidden");
    studentFormSection?.classList.add("hidden");
    feedbackSection?.classList.add("hidden");

    staffManagementSection?.classList.remove("hidden");
}


// STAFF MANAGEMENT RENDER
function renderStaffManagement() {
    if (!staffManagementSection || !staffListContainer) return;

    const rows = staffMembers.map(staff => `
        <tr>
            <td>#${staff.user_id}</td>
            <td><strong>${escapeHTML(staff.name)}</strong></td>
            <td>${escapeHTML(staff.email)}</td>

            <td class="action-cell">
                <button
                    class="table-action"
                    data-delete-staff="${staff.user_id}"
                    style="color: #dc2626;">
                    Delete
                </button>
            </td>
        </tr>
    `);

    staffListContainer.innerHTML = tableMarkup(
        ["STAFF ID", "NAME", "EMAIL", "ACTIONS"],
        rows
    );
}

// DELETE MAINTENANCE STAFF
staffListContainer?.addEventListener("click", async event => {
    const button = event.target.closest("[data-delete-staff]");

    if (!button) return;

    const staffId = button.dataset.deleteStaff;

    const staff = staffMembers.find(
        s => Number(s.user_id) === Number(staffId)
    );

    if (!staff) return;

    const confirmed = confirm(
        `Are you sure you want to delete ${staff.name}?\n\n` +
        "This action cannot be undone."
    );

    if (!confirmed) return;

    button.disabled = true;
    button.textContent = "Deleting...";

    try {
        const data = await apiRequest(`/admin/staff/${staffId}`, {
            method: "DELETE"
        });

        showToast(data.message || "Staff deleted successfully!");

        await loadAdmin();

    } catch (error) {
        showToast(error.message);

        button.disabled = false;
        button.textContent = "Delete";
    }
});


// STAFF MANAGEMENT NAVIGATION
staffNavLink?.addEventListener("click", async event => {
    event.preventDefault();

    if (role !== "Admin") return;

    setActiveNav(staffNavLink);
    showStaffManagement();

    staffListContainer.innerHTML =
        `<div class="loading-state">Loading staff...</div>`;

    try {
        await loadAdmin();

        showStaffManagement();

        staffManagementSection?.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    } catch (error) {
        staffListContainer.innerHTML =
            `<div class="empty-state">${escapeHTML(error.message)}</div>`;

        showToast(error.message);
    }
});


// ALL COMPLAINTS / MY COMPLAINTS NAVIGATION
workNavLink?.addEventListener("click", async event => {
    event.preventDefault();

    setActiveNav(workNavLink);
    showWorkArea();

    workArea?.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

    await loadWorkspace();
});


// OVERVIEW NAVIGATION
overviewNavLink?.addEventListener("click", async event => {
    event.preventDefault();

    setActiveNav(overviewNavLink);
    showWorkArea();

    overviewSection?.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

    await loadWorkspace();
});


// CREATE STAFF ACCOUNT
document.getElementById("createStaffForm")
    ?.addEventListener("submit", async event => {

        event.preventDefault();

        if (role !== "Admin") {
            return showToast("Only Admin can create staff accounts.");
        }

        const form = event.currentTarget;
        const button = form.querySelector("button[type='submit']");

        button.disabled = true;

        try {
            const data = await apiRequest("/admin/staff", {
                method: "POST",

                body: JSON.stringify({
                    name: document.getElementById("staffName").value.trim(),
                    email: document.getElementById("staffEmail").value.trim(),
                    phone: document.getElementById("staffPhone").value.trim(),
                    password: document.getElementById("staffPassword").value
                })
            });

            form.reset();

            showToast(data.message || "Staff account created successfully!");

            await loadAdmin();

        } catch (error) {
            showToast(error.message);

        } finally {
            button.disabled = false;
        }
    });


// STATUS HELPERS
function statusClass(status) {
    return `status-${String(status || "")
        .toLowerCase()
        .replaceAll(" ", "-")}`;
}

function statusPill(status) {
    return `<span class="status-pill ${statusClass(status)}">${escapeHTML(status)}</span>`;
}


// STATISTICS
function setStats(items) {
    const total = items.length;

    const pending = items.filter(
        x => x.status_name === "Pending"
    ).length;

    const resolved = items.filter(
        x => x.status_name === "Resolved"
    ).length;

    const stats = [
        ["Total reports", total, "All recorded requests", "▤"],
        ["Pending", pending, "Awaiting action", "◷"],
        ["Resolved", resolved, "Successfully completed", "✓"]
    ];

    document.getElementById("statsGrid").innerHTML =
        stats.map(s => `
            <div class="stat-card">
                <div class="stat-top">
                    <span>${s[0]}</span>
                    <span class="stat-icon">${s[3]}</span>
                </div>
                <div class="stat-value">${s[1]}</div>
                <div class="stat-note">${s[2]}</div>
            </div>
        `).join("");
}


// DATE FORMAT
function dateText(value) {
    if (!value) return "—";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? escapeHTML(value)
        : date.toLocaleDateString(undefined, {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
}


// TABLE GENERATOR
function tableMarkup(headers, rows) {
    if (!rows.length) {
        return `<div class="empty-state">No records found yet.</div>`;
    }

    return `
        <table class="records-table">
            <thead>
                <tr>
                    ${headers.map(h => `<th>${h}</th>`).join("")}
                </tr>
            </thead>
            <tbody>
                ${rows.join("")}
            </tbody>
        </table>
    `;
}


// STUDENT WORKSPACE
async function loadStudent() {
    studentFormSection?.classList.remove("hidden");
    feedbackSection?.classList.remove("hidden");

    document.getElementById("navWorkLabel").textContent =
        "My complaints";

    document.getElementById("workTitle").textContent =
        "My complaints";

    document.getElementById("workDescription").textContent =
        "Review the reports you have submitted and track their progress.";

    const data = await apiRequest("/complaints/my");

    allComplaints = data.complaints || [];

    console.log("Complaint status values:", allComplaints.map(c => ({
        id: c.complaint_id,
        status: c.status_name,
        title: c.title
    })));

    setStats(allComplaints);

    const rows = allComplaints.map(c => `
        <tr>
            <td>
                <strong>
                    #${c.complaint_id} · ${escapeHTML(c.title)}
                </strong>
                <br>
                <small>${escapeHTML(c.category_name)}</small>
            </td>

            <td>
                ${escapeHTML(c.building_name)}
                ${c.room_number
                    ? ` · ${escapeHTML(c.room_number)}`
                    : ""}
            </td>

            <td>${statusPill(c.status_name)}</td>

            <td>${dateText(c.created_at)}</td>

            <td class="action-cell">
                <button class="table-action"
                    data-history="${c.complaint_id}">
                    History
                </button>

                ${
                    c.status_name === "Resolved"
                        ? `
                            <button class="table-action"
                                data-feedback="${c.complaint_id}">
                                Feedback
                            </button>
                        `
                        : ""
                }

                ${
                    c.status_name === "Pending"
                        ? `
                            <button class="table-action"
                                data-edit-complaint="${c.complaint_id}">
                                Edit
                            </button>

                            <button class="table-action"
                                data-delete-complaint="${c.complaint_id}">
                                Delete
                            </button>
                        `
                        : ""
                }
            </td>
        </tr>
    `);

    recordsContainer.innerHTML = tableMarkup(
        ["COMPLAINT", "LOCATION", "STATUS", "SUBMITTED", "ACTIONS"],
        rows
    );

    await loadMyFeedback();
}


// LOAD MY FEEDBACK
async function loadMyFeedback() {
    try {
        const data = await apiRequest("/feedback/my");

        allFeedback = data.feedback || [];

        const rows = allFeedback.map(f => `
            <tr>
                <td>
                    <strong>
                        #${f.feedback_id} · ${escapeHTML(f.title || "Complaint")}
                    </strong>
                    <br>
                    <small>Complaint #${f.complaint_id}</small>
                </td>

                <td>${f.rating}/5</td>

                <td>${escapeHTML(f.comments || "No comments")}</td>

                <td>${dateText(f.created_at)}</td>

                <td class="action-cell">
                    <button class="table-action"
                        data-edit-feedback="${f.feedback_id}">
                        Edit
                    </button>

                    <button class="table-action"
                        data-delete-feedback="${f.feedback_id}">
                        Delete
                    </button>
                </td>
            </tr>
        `);

        feedbackContainer.innerHTML = tableMarkup(
            ["COMPLAINT", "RATING", "COMMENTS", "SUBMITTED", "ACTIONS"],
            rows
        );

    } catch (error) {
        feedbackContainer.innerHTML =
            `<div class="empty-state">${escapeHTML(error.message)}</div>`;
    }
}


// ADMIN WORKSPACE
async function loadAdmin() {
    studentFormSection?.classList.add("hidden");
    feedbackSection?.classList.add("hidden");

    document.getElementById("navWorkLabel").textContent =
        "All complaints";

    document.getElementById("workTitle").textContent =
        "All complaints";

    document.getElementById("workDescription").textContent =
        "Review requests, assign staff, and manage complaint status.";

    const [complaintData, staffData] = await Promise.all([
        apiRequest("/admin/complaints"),
        apiRequest("/admin/staff")
    ]);

    allComplaints = complaintData.complaints || [];
    staffMembers = staffData.staff || [];

    renderStaffManagement();

    setStats(allComplaints);

    const rows = allComplaints.map(c => `
        <tr>
            <td>
                <strong>
                    #${c.complaint_id} · ${escapeHTML(c.title)}
                </strong>
                <br>
                <small>
                    ${escapeHTML(c.submitted_by)} ·
                    ${escapeHTML(c.email)}
                </small>
            </td>

            <td>
                ${escapeHTML(c.building_name)}
                ${c.room_number
                    ? ` · ${escapeHTML(c.room_number)}`
                    : ""}
            </td>

            <td>${escapeHTML(c.category_name)}</td>

            <td>${statusPill(c.status_name)}</td>

            <td class="action-cell">
                <select class="table-select"
                    id="staff-${c.complaint_id}">
                    <option value="">Assign staff</option>

                    ${staffMembers.map(s => `
                        <option value="${s.user_id}">
                            ${escapeHTML(s.name)} (#${s.user_id})
                        </option>
                    `).join("")}
                </select>

                <button class="table-action"
                    data-assign="${c.complaint_id}">
                    Assign
                </button>

                <br>

                <select class="table-select"
                    id="status-${c.complaint_id}">
                    <option value="">Change status</option>

                    ${["Pending", "Assigned", "In Progress", "Resolved", "Rejected"]
                        .map(s => `<option>${s}</option>`)
                        .join("")}
                </select>

                <button class="table-action"
                    data-status="${c.complaint_id}">
                    Update
                </button>
            </td>
        </tr>
    `);

    recordsContainer.innerHTML = tableMarkup(
        [
            "COMPLAINT / SUBMITTED BY",
            "LOCATION",
            "CATEGORY",
            "STATUS",
            "ADMIN ACTIONS"
        ],
        rows
    );
}


// STAFF WORKSPACE
async function loadStaff() {
    studentFormSection?.classList.add("hidden");
    feedbackSection?.classList.add("hidden");

    document.getElementById("navWorkLabel").textContent =
        "Assigned work";

    document.getElementById("workTitle").textContent =
        "Assigned complaints";

    document.getElementById("workDescription").textContent =
        "Update the progress of facility issues assigned to you.";

    const data = await apiRequest("/staff/complaints");

    allComplaints = data.complaints || [];

    setStats(allComplaints);

    const rows = allComplaints.map(c => `
        <tr>
            <td>
                <strong>
                    #${c.complaint_id} · ${escapeHTML(c.title)}
                </strong>
                <br>
                <small>${escapeHTML(c.description)}</small>
            </td>

            <td>
                ${escapeHTML(c.building_name)}
                ${c.room_number
                    ? ` · ${escapeHTML(c.room_number)}`
                    : ""}
            </td>

            <td>${escapeHTML(c.category_name)}</td>

            <td>${statusPill(c.status_name)}</td>

            <td class="action-cell">
                <select class="table-select"
                    id="staff-status-${c.complaint_id}">
                    <option value="">Update status</option>
                    <option>In Progress</option>
                    <option>Resolved</option>
                </select>

                <button class="table-action"
                    data-staff-status="${c.complaint_id}">
                    Save
                </button>
            </td>
        </tr>
    `);

    recordsContainer.innerHTML = tableMarkup(
        ["COMPLAINT", "LOCATION", "CATEGORY", "STATUS", "UPDATE"],
        rows
    );
}


// LOAD WORKSPACE
async function loadWorkspace() {
    recordsContainer.innerHTML =
        `<div class="loading-state">Loading workspace...</div>`;

    try {
        if (role === "Admin") {
            await loadAdmin();

        } else if (role === "Maintenance Staff") {
            await loadStaff();

        } else {
            await loadStudent();
        }

    } catch (error) {
        recordsContainer.innerHTML =
            `<div class="empty-state">${escapeHTML(error.message)}</div>`;

        showToast(error.message);
    }
}


// USER INFORMATION
document.getElementById("userName").textContent =
    currentUser?.name || "User";

document.getElementById("userRole").textContent =
    role || "User";

document.getElementById("userAvatar").textContent =
    (currentUser?.name || "U").charAt(0).toUpperCase();

document.getElementById("welcomeTitle").textContent =
    `${role || "User"} dashboard`;

document.getElementById("bannerTitle").textContent =
    `Welcome back, ${(currentUser?.name || "there").split(" ")[0]}`;

if (role === "Admin") {
    document.getElementById("bannerText").textContent =
        "Oversee campus facility reports and coordinate the maintenance team.";

} else if (role === "Maintenance Staff") {
    document.getElementById("bannerText").textContent =
        "Your assigned tasks are here. Keep the campus running smoothly.";
}


// SUBMIT COMPLAINT
const complaintForm = document.getElementById("complaintForm");

complaintForm?.addEventListener("submit", async event => {
    event.preventDefault();

    const button = complaintForm.querySelector("button[type='submit']");

    button.disabled = true;

    try {
        const data = await apiRequest("/complaints", {
            method: "POST",

            body: JSON.stringify({
                title: document.getElementById("complaintTitle").value.trim(),

                location_id: Number(
                    document.getElementById("complaintLocation").value
                ),

                category_id: Number(
                    document.getElementById("complaintCategory").value
                ),

                description: document
                    .getElementById("complaintDescription")
                    .value.trim()
            })
        });

        complaintForm.reset();

        showToast(data.message || "Complaint submitted successfully!");

        await loadWorkspace();

    } catch (error) {
        showToast(error.message);

    } finally {
        button.disabled = false;
    }
});


// ALL TABLE ACTIONS
recordsContainer.addEventListener("click", async event => {
    const button = event.target.closest("button");

    if (!button) return;

    try {

        // VIEW COMPLAINT HISTORY
        if (button.dataset.history) {
            const data = await apiRequest(
                `/complaints/${button.dataset.history}/history`
            );

            const historyText = (data.history || [])
                .map(h =>
                    `${h.status_name} — ${h.remarks} (${dateText(h.updated_at)})`
                )
                .join("\n");

            alert(historyText || "No history available.");
        }


        // SUBMIT FEEDBACK
        if (button.dataset.feedback) {
            const rating = prompt(
                "Rate the maintenance service from 1 to 5:"
            );

            if (rating === null) return;

            const ratingNumber = Number(rating);

            if (
                !Number.isInteger(ratingNumber) ||
                ratingNumber < 1 ||
                ratingNumber > 5
            ) {
                return showToast("Rating must be between 1 and 5.");
            }

            const comments = prompt("Any comments? (Optional)") || "";

            const data = await apiRequest(
                `/feedback/${button.dataset.feedback}`,
                {
                    method: "POST",

                    body: JSON.stringify({
                        rating: ratingNumber,
                        comments
                    })
                }
            );

            showToast(data.message || "Feedback submitted!");

            await loadWorkspace();
        }


        // EDIT COMPLAINT
        if (button.dataset.editComplaint) {
            const id = Number(button.dataset.editComplaint);

            const complaint = allComplaints.find(
                c => Number(c.complaint_id) === id
            );

            if (!complaint) return;

            const title = prompt(
                "Enter complaint title:",
                complaint.title
            );

            if (title === null) return;

            const location_id = prompt(
                "Enter location ID:\n1. Academic Building A - Room 101\n2. Academic Building A - Room 201\n3. Academic Building B - Room 102\n4. Library - Main Floor\n5. Cafeteria - Ground Floor\n6. Administrative Building - Office",
                complaint.location_id || ""
            );

            if (location_id === null) return;

            const category_id = prompt(
                "Enter category ID:\n1. Electrical\n2. Air Conditioning\n3. Projector\n4. Computer & Network\n5. Furniture\n6. Washroom\n7. Other",
                complaint.category_id || ""
            );

            if (category_id === null) return;

            const description = prompt(
                "Enter complaint description:",
                complaint.description || ""
            );

            if (description === null) return;

            const data = await apiRequest(`/complaints/${id}`, {
                method: "PATCH",

                body: JSON.stringify({
                    title,
                    location_id: Number(location_id),
                    category_id: Number(category_id),
                    description
                })
            });

            showToast(data.message || "Complaint updated!");

            await loadWorkspace();
        }


        // DELETE COMPLAINT
        if (button.dataset.deleteComplaint) {
            const id = button.dataset.deleteComplaint;

            if (!confirm(
                "Are you sure you want to delete this pending complaint?"
            )) {
                return;
            }

            const data = await apiRequest(`/complaints/${id}`, {
                method: "DELETE"
            });

            showToast(data.message || "Complaint deleted!");

            await loadWorkspace();
        }


        // ASSIGN STAFF
        if (button.dataset.assign) {
            const staff_id = Number(
                document.getElementById(
                    `staff-${button.dataset.assign}`
                ).value
            );

            if (!staff_id) {
                return showToast("Select a staff member first.");
            }

            const data = await apiRequest(
                `/admin/complaints/${button.dataset.assign}/assign`,
                {
                    method: "POST",
                    body: JSON.stringify({ staff_id })
                }
            );

            showToast(data.message || "Staff assigned!");

            await loadWorkspace();
        }


        // ADMIN STATUS UPDATE
        if (button.dataset.status) {
            const status_name = document.getElementById(
                `status-${button.dataset.status}`
            ).value;

            if (!status_name) {
                return showToast("Select a status first.");
            }

            const data = await apiRequest(
                `/admin/complaints/${button.dataset.status}/status`,
                {
                    method: "PATCH",
                    body: JSON.stringify({ status_name })
                }
            );

            showToast(data.message || "Status updated!");

            await loadWorkspace();
        }


        // STAFF STATUS UPDATE
        if (button.dataset.staffStatus) {
            const status_name = document.getElementById(
                `staff-status-${button.dataset.staffStatus}`
            ).value;

            if (!status_name) {
                return showToast("Select a status first.");
            }

            const data = await apiRequest(
                `/staff/complaints/${button.dataset.staffStatus}/status`,
                {
                    method: "PATCH",
                    body: JSON.stringify({ status_name })
                }
            );

            showToast(data.message || "Status updated!");

            await loadWorkspace();
        }

    } catch (error) {
        showToast(error.message);
    }
});


// FEEDBACK ACTIONS
feedbackContainer.addEventListener("click", async event => {
    const button = event.target.closest("button");

    if (!button) return;

    try {

        // EDIT FEEDBACK
        if (button.dataset.editFeedback) {
            const id = Number(button.dataset.editFeedback);

            const feedback = allFeedback.find(
                f => Number(f.feedback_id) === id
            );

            if (!feedback) return;

            const rating = prompt(
                "Enter rating (1 to 5):",
                feedback.rating
            );

            if (rating === null) return;

            const ratingNumber = Number(rating);

            if (
                !Number.isInteger(ratingNumber) ||
                ratingNumber < 1 ||
                ratingNumber > 5
            ) {
                return showToast("Rating must be between 1 and 5.");
            }

            const comments = prompt(
                "Edit your comments:",
                feedback.comments || ""
            );

            if (comments === null) return;

            const data = await apiRequest(`/feedback/${id}`, {
                method: "PATCH",

                body: JSON.stringify({
                    rating: ratingNumber,
                    comments
                })
            });

            showToast(data.message || "Feedback updated!");

            await loadMyFeedback();
        }


        // DELETE FEEDBACK
        if (button.dataset.deleteFeedback) {
            const id = button.dataset.deleteFeedback;

            if (!confirm("Are you sure you want to delete this feedback?")) {
                return;
            }

            const data = await apiRequest(`/feedback/${id}`, {
                method: "DELETE"
            });

            showToast(data.message || "Feedback deleted!");

            await loadMyFeedback();
        }

    } catch (error) {
        showToast(error.message);
    }
});


// REFRESH
document.getElementById("refreshBtn")
    ?.addEventListener("click", loadWorkspace);


// LOGOUT
document.getElementById("logoutBtn")
    ?.addEventListener("click", () => {
        sessionStorage.clear();
        window.location.href = "index.html";
    });


// INITIAL LOAD
hideStaffManagement();
loadWorkspace();
