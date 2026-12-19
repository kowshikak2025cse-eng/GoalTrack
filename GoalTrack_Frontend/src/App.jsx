
import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";

const API = import.meta.env.VITE_API_URL || "";

const api = axios.create({ baseURL: API });

api.interceptors.request.use((config) => {
    const token = localStorage.getItem("goaltrack_token");

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

function App() {
    const [token, setToken] = useState(
        localStorage.getItem("goaltrack_token")
    );

    const [userEmail, setUserEmail] = useState(
        localStorage.getItem("goaltrack_email") || ""
    );

    const [role, setRole] = useState(
        localStorage.getItem("goaltrack_role") || ""
    );

    const [page, setPage] = useState(
        localStorage.getItem("goaltrack_role") === "admin"
            ? "users"
            : "dashboard"
    );

    const [users, setUsers] = useState([]);
    const [goals, setGoals] = useState([]);
    const [tasks, setTasks] = useState([]);

    const [loading, setLoading] = useState(false);
    const [notice, setNotice] = useState("");
    const [authMode, setAuthMode] = useState("login");

    const [auth, setAuth] = useState({
        name: "",
        email: "",
        password: "",
        role: "user"
    });

    const [goalForm, setGoalForm] = useState({
        title: "",
        description: "",
        startDate: "",
        deadline: ""
    });

    const [taskForm, setTaskForm] = useState({
        goalId: "",
        taskName: "",
        dueDate: ""
    });

    const completedTasks = tasks.filter(
        (t) => t.isCompleted
    ).length;

    const percent = tasks.length
        ? Math.round((completedTasks / tasks.length) * 100)
        : 0;

    const activeGoals = goals.filter(
        (g) => g.status !== "Completed"
    ).length;

    function message(text) {
        setNotice(text);
        window.setTimeout(() => setNotice(""), 3500);
    }

    // Decode JWT token
    function decodeToken(tokenValue) {
        const base64 = tokenValue
            .split(".")[1]
            .replace(/-/g, "+")
            .replace(/_/g, "/");

        return JSON.parse(atob(base64));
    }

    // Load only logged-in user's goals and tasks
    async function loadData() {
        if (role !== "user") return;

        setLoading(true);

        try {
            const [goalRes, taskRes] = await Promise.all([
                api.get("/api/goals/allgoals"),
                api.get("/api/tasks/alltasks")
            ]);

            setGoals(
                Array.isArray(goalRes.data) ? goalRes.data : []
            );

            setTasks(
                Array.isArray(taskRes.data) ? taskRes.data : []
            );
        } catch (err) {
            message(
                err.response?.data?.message ||
                "Could not load data. Check your backend server."
            );
        } finally {
            setLoading(false);
        }
    }

    // Admin: Load registered users only
    async function getUsers() {
        if (role !== "admin") return;

        setLoading(true);

        try {
            const res = await api.get("/api/users/users");

            setUsers(
                Array.isArray(res.data) ? res.data : []
            );
        } catch (err) {
            message(
                err.response?.data?.message ||
                "Unable to load users."
            );
        } finally {
            setLoading(false);
        }
    }

    // Load data according to role
    useEffect(() => {
        if (!token || !role) return;

        if (role === "admin") {
            setPage("users");
            getUsers();
        } else if (role === "user") {
            loadData();
        }
    }, [token, role]);

    // Login and Registration
    async function handleAuth(e) {
        e.preventDefault();

        try {
            if (authMode === "register") {
                await api.post("/api/users/register", {
                    name: auth.name,
                    email: auth.email,
                    password: auth.password,
                    role: "user"
                });

                message("Registration successful. Please log in.");
                setAuthMode("login");
                setAuth({
                    name: "",
                    email: auth.email,
                    password: "",
                    role: "user"
                });

            } else {
                const res = await api.post("/api/users/login", {
                    email: auth.email,
                    password: auth.password
                });

                const newToken = res.data.Token || res.data.token;

                if (!newToken) {
                    throw new Error("Token was not returned by the server.");
                }

                const payload = decodeToken(newToken);

                if (payload.role !== "admin" && payload.role !== "user") {
                    throw new Error("Invalid user role.");
                }

                localStorage.setItem("goaltrack_token", newToken);
                localStorage.setItem("goaltrack_email", auth.email);
                localStorage.setItem("goaltrack_role", payload.role);

                setToken(newToken);
                setUserEmail(auth.email);
                setRole(payload.role);

                setPage(
                    payload.role === "admin" ? "users" : "dashboard"
                );

                setGoals([]);
                setTasks([]);
                setUsers([]);
            }

        } catch (err) {
            message(
                err.response?.data?.message ||
                err.message ||
                "Authentication failed."
            );
        }
    }

    // Logout
    function logout() {
        localStorage.removeItem("goaltrack_token");
        localStorage.removeItem("goaltrack_email");
        localStorage.removeItem("goaltrack_role");

        setToken(null);
        setUserEmail("");
        setRole("");
        setUsers([]);
        setGoals([]);
        setTasks([]);
        setPage("dashboard");
    }

    // Add Goal
    async function addGoal(e) {
        e.preventDefault();

        try {
            await api.post("/api/goals/addgoals", goalForm);

            setGoalForm({
                title: "",
                description: "",
                startDate: "",
                deadline: ""
            });

            await loadData();
            setPage("goals");
            message("Goal added successfully.");

        } catch (err) {
            message(
                err.response?.data?.message ||
                "Unable to add goal."
            );
        }
    }

    // Add Task
    async function addTask(e) {
        e.preventDefault();

        try {
            await api.post("/api/tasks/addtask", taskForm);

            setTaskForm({
                goalId: "",
                taskName: "",
                dueDate: ""
            });

            await loadData();
            setPage("tasks");
            message("Task added successfully.");

        } catch (err) {
            message(
                err.response?.data?.message ||
                "Unable to add task."
            );
        }
    }

    // Update Task Status
    async function toggleTask(task) {
        try {
            await api.put(`/api/tasks/tasks/${task._id}/status`, {
                isCompleted: !task.isCompleted
            });

            await loadData();

        } catch (err) {
            message(
                err.response?.data?.message ||
                "Unable to update task."
            );
        }
    }

    // Update Goal Status
    async function toggleGoal(goal) {
        try {
            await api.put(`/api/goals/updategoal/${goal._id}/status`, {
                status:
                    goal.status === "Completed"
                        ? "Active"
                        : "Completed"
            });

            await loadData();

        } catch (err) {
            message(
                err.response?.data?.message ||
                "Unable to update goal."
            );
        }
    }

    // Delete Goal
    async function deleteGoal(id) {
        if (!window.confirm("Delete this goal and its tasks?")) {
            return;
        }

        try {
            await api.delete(`/api/goals/deletegoal/${id}`);
            await loadData();
            message("Goal deleted.");

        } catch (err) {
            message(
                err.response?.data?.message ||
                "Unable to delete goal."
            );
        }
    }

    // Delete Task
    async function deleteTask(id) {
        if (!window.confirm("Delete this task?")) {
            return;
        }

        try {
            await api.delete(`/api/tasks/deletetask/${id}`);
            await loadData();
            message("Task deleted.");

        } catch (err) {
            message(
                err.response?.data?.message ||
                "Unable to delete task."
            );
        }
    }

    // Count tasks under each goal
    const tasksByGoal = useMemo(() => {
        const map = {};

        tasks.forEach((task) => {
            const goalId =
                typeof task.goalId === "object"
                    ? task.goalId?._id
                    : task.goalId;

            map[goalId] = (map[goalId] || 0) + 1;
        });

        return map;
    }, [tasks]);

    // Sort goals: Active first, Completed at bottom
    const sortedGoals = useMemo(() => [
        ...goals.filter((g) => g.status !== "Completed"),
        ...goals.filter((g) => g.status === "Completed")
    ], [goals]);

    // Authentication Page
    if (!token) {
        return (
            <main className="auth-layout">
                <section className="auth-panel">

                    <div className="brand-mark">G</div>

                    <p className="eyebrow">
                        PERSONAL PRODUCTIVITY
                    </p>

                    <h1>
                        Make progress
                        <br />
                        <span>one goal at a time.</span>
                    </h1>

                    <p className="muted intro">
                        Plan your goals, organize small tasks,
                        and keep track of your progress.
                    </p>

                    <form className="auth-form" onSubmit={handleAuth}>

                        {authMode === "register" && (
                            <label>
                                Full name

                                <input
                                    required
                                    minLength="3"
                                    value={auth.name}
                                    onChange={(e) =>
                                        setAuth({
                                            ...auth,
                                            name: e.target.value
                                        })
                                    }
                                    placeholder="Your name"
                                />
                            </label>
                        )}

                        <label>
                            Email address

                            <input
                                required
                                type="email"
                                value={auth.email}
                                onChange={(e) =>
                                    setAuth({
                                        ...auth,
                                        email: e.target.value
                                    })
                                }
                                placeholder="name@example.com"
                            />
                        </label>

                        <label>
                            Password

                            <input
                                required
                                minLength="8"
                                type="password"
                                value={auth.password}
                                onChange={(e) =>
                                    setAuth({
                                        ...auth,
                                        password: e.target.value
                                    })
                                }
                                placeholder="At least 8 characters"
                            />
                        </label>

                        <button
                            className="primary-btn full"
                            type="submit"
                        >
                            {authMode === "login"
                                ? "Log in"
                                : "Create account"}
                        </button>

                    </form>

                    <p className="switch-auth">
                        {authMode === "login"
                            ? "New to GoalTrack?"
                            : "Already have an account?"}

                        <button
                            onClick={() =>
                                setAuthMode(
                                    authMode === "login"
                                        ? "register"
                                        : "login"
                                )
                            }
                        >
                            {authMode === "login"
                                ? "Create account"
                                : "Log in"}
                        </button>
                    </p>

                    {notice && (
                        <div className="toast auth-toast">
                            {notice}
                        </div>
                    )}

                </section>

                <aside className="auth-art">
                    <div className="art-circle circle-one"></div>
                    <div className="art-circle circle-two"></div>

                    <div className="quote-card">
                        <span className="quote-icon">✦</span>

                        <h2>
                            Small steps.
                            <br />
                            Meaningful progress.
                        </h2>

                        <p>
                            Turn what you want to achieve into
                            a plan you can follow.
                        </p>

                        <div className="mini-progress">
                            <span></span>
                        </div>

                        <small>Every step counts</small>
                    </div>
                </aside>
            </main>
        );
    }

    // Dashboard Page
    return (
        <div className="app-shell">

            <aside className="sidebar">

                <div className="brand">
                    <div className="brand-mark small">G</div>
                    <span>GoalTrack</span>
                </div>

                <p className="nav-label">
                    {role === "admin" ? "ADMIN PANEL" : "WORKSPACE"}
                </p>

                <nav>

                    {(role === "admin"
                        ? [
                            ["users", "♙", "All Users"]
                        ]
                        : [
                            ["dashboard", "▦", "Dashboard"],
                            ["goals", "◎", "My Goals"],
                            ["tasks", "✓", "My Tasks"],
                            ["addgoal", "+", "Add a Goal"],
                            ["addtask", "＋", "Add a Task"]
                        ]
                    ).map(([key, icon, label]) => (

                        <button
                            key={key}
                            className={`nav-item ${
                                page === key ? "selected" : ""
                            }`}
                            onClick={() => setPage(key)}
                        >
                            <span className="nav-icon">{icon}</span>
                            {label}
                        </button>

                    ))}

                </nav>

                <div className="sidebar-bottom">

                    <div className="profile-avatar">
                        {(userEmail[0] || "U").toUpperCase()}
                    </div>

                    <div className="profile-info">
                        <strong>
                            {userEmail.split("@")[0]}
                        </strong>

                        <span>{role}</span>
                    </div>

                    <button
                        className="logout"
                        title="Log out"
                        onClick={logout}
                    >
                        ↪
                    </button>

                </div>

            </aside>

            <main className="main-content">

                <header className="topbar">

                    <div>
                        <p className="eyebrow">
                            {role === "admin"
                                ? "ADMINISTRATION"
                                : "YOUR PERSONAL SPACE"}
                        </p>

                        <h2>
                            {role === "admin"
                                ? "Users Management"
                                : page === "dashboard"
                                    ? "Dashboard"
                                    : page === "goals"
                                        ? "My Goals"
                                        : page === "tasks"
                                            ? "My Tasks"
                                            : page === "addgoal"
                                                ? "Create a Goal"
                                                : "Create a Task"}
                        </h2>
                    </div>

                    <button
                        className="outline-btn"
                        onClick={
                            role === "admin"
                                ? getUsers
                                : loadData
                        }
                    >
                        ↻ <span>Refresh</span>
                    </button>

                </header>

                {notice && <div className="toast">{notice}</div>}

                {loading && (
                    <p className="muted">Loading data...</p>
                )}

                {/* ADMIN USERS PAGE */}

                {role === "admin" && page === "users" && (

                    <section className="panel">

                        <div className="panel-heading">

                            <div>
                                <p className="eyebrow">
                                    ADMIN PANEL
                                </p>

                                <h3>Registered Users</h3>
                            </div>

                            <span className="status active">
                                {users.length} Users
                            </span>

                        </div>

                        {users.length > 0 ? (

                            <div className="user-table-wrapper">

                                <table className="user-table">

                                    <thead>
                                        <tr>
                                            <th>S.No</th>
                                            <th>Name</th>
                                            <th>Email</th>
                                            <th>Role</th>
                                        </tr>
                                    </thead>

                                    <tbody>

                                        {users.map((user, index) => (

                                            <tr key={user._id}>

                                                <td>{index + 1}</td>

                                                <td>{user.name}</td>

                                                <td>{user.email}</td>

                                                <td>
                                                    <span className="status active">
                                                        {user.role}
                                                    </span>
                                                </td>

                                            </tr>

                                        ))}

                                    </tbody>

                                </table>

                            </div>

                        ) : (

                            !loading && (
                                <Empty text="No registered users found." />
                            )

                        )}

                    </section>

                )}

                {/* USER PAGES */}

                {role === "user" && (

                    <>

                        {/* USER DASHBOARD */}

                        {page === "dashboard" && (

                            <>

                                <section className="welcome-card">

                                    <div>
                                        <p className="eyebrow light">
                                            KEEP MOVING FORWARD
                                        </p>

                                        <h1>Welcome back!</h1>

                                        <p>
                                            Your next achievement starts
                                            with one small step.
                                        </p>
                                    </div>

                                    <div className="welcome-symbol">✦</div>

                                </section>

                                <section className="stats-grid">

                                    <Stat
                                        title="Total goals"
                                        value={goals.length}
                                        icon="◎"
                                    />

                                    <Stat
                                        title="Active goals"
                                        value={activeGoals}
                                        icon="◷"
                                    />

                                    <Stat
                                        title="Total tasks"
                                        value={tasks.length}
                                        icon="☷"
                                    />

                                    <Stat
                                        title="Tasks completed"
                                        value={completedTasks}
                                        icon="✓"
                                    />

                                </section>

                                <section className="content-grid">

                                    <div className="panel progress-panel">

                                        <div className="panel-heading">

                                            <div>
                                                <p className="eyebrow">
                                                    OVERVIEW
                                                </p>

                                                <h3>Task completion</h3>
                                            </div>

                                            <span className="percent">
                                                {percent}%
                                            </span>

                                        </div>

                                        <div className="progress-track">
                                            <span
                                                style={{
                                                    width: `${percent}%`
                                                }}
                                            ></span>
                                        </div>

                                        <p className="muted">
                                            {completedTasks} of {tasks.length}
                                            {" "}tasks completed
                                        </p>

                                    </div>

                                    <div className="panel">

                                        <div className="panel-heading">
                                            <div>
                                                <p className="eyebrow">
                                                    GET STARTED
                                                </p>

                                                <h3>Quick actions</h3>
                                            </div>
                                        </div>

                                        <button
                                            className="quick-action"
                                            onClick={() => setPage("addgoal")}
                                        >
                                            ＋
                                            <span>
                                                <b>Create a goal</b>
                                                <small>
                                                    Set something you want
                                                    to achieve
                                                </small>
                                            </span>
                                            →
                                        </button>

                                        <button
                                            className="quick-action"
                                            onClick={() => setPage("addtask")}
                                        >
                                            ✓
                                            <span>
                                                <b>Add a task</b>
                                                <small>
                                                    Break a goal into smaller steps
                                                </small>
                                            </span>
                                            →
                                        </button>

                                    </div>

                                </section>

                                <section className="panel">

                                    <div className="panel-heading">

                                        <div>
                                            <p className="eyebrow">
                                                YOUR PLAN
                                            </p>

                                            <h3>Recent goals</h3>
                                        </div>

                                        <button
                                            className="text-btn"
                                            onClick={() => setPage("goals")}
                                        >
                                            View all →
                                        </button>

                                    </div>

                                    {goals.length ? (

                                        <div className="goal-list">

                                            {goals.slice(0, 4).map((g) => (

                                                <GoalRow
                                                    key={g._id}
                                                    goal={g}
                                                    count={
                                                        tasksByGoal[g._id] || 0
                                                    }
                                                    onToggle={toggleGoal}
                                                    onDelete={deleteGoal}
                                                />

                                            ))}

                                        </div>

                                    ) : (

                                        <Empty text="No goals yet. Create your first goal to get started." />

                                    )}

                                </section>

                            </>

                        )}

                        {/* MY GOALS */}

                        {page === "goals" && (

                            <>

                                <section className="panel">

                                    <div className="panel-heading">

                                        <div>
                                            <p className="eyebrow">
                                                WHAT YOU WANT TO ACHIEVE
                                            </p>

                                            <h3>Active Goals</h3>
                                        </div>

                                        <button
                                            className="primary-btn"
                                            onClick={() => setPage("addgoal")}
                                        >
                                            ＋ New goal
                                        </button>

                                    </div>

                                    {sortedGoals.filter(g => g.status !== "Completed").length ? (

                                        <div className="goal-list">

                                            {sortedGoals.filter(g => g.status !== "Completed").map((g) => (

                                                <GoalRow
                                                    key={g._id}
                                                    goal={g}
                                                    count={tasksByGoal[g._id] || 0}
                                                    onToggle={toggleGoal}
                                                    onDelete={deleteGoal}
                                                />

                                            ))}

                                        </div>

                                    ) : (

                                        <Empty text="No active goals. Create a new goal to get started." />

                                    )}

                                </section>

                                {sortedGoals.filter(g => g.status === "Completed").length > 0 && (

                                    <section className="panel">

                                        <div className="panel-heading">

                                            <div>
                                                <p className="eyebrow">
                                                    ACHIEVEMENTS
                                                </p>

                                                <h3>Completed Goals</h3>
                                            </div>

                                            <span className="status done">
                                                {sortedGoals.filter(g => g.status === "Completed").length} Completed
                                            </span>

                                        </div>

                                        <div className="goal-list">

                                            {sortedGoals.filter(g => g.status === "Completed").map((g) => (

                                                <GoalRow
                                                    key={g._id}
                                                    goal={g}
                                                    count={tasksByGoal[g._id] || 0}
                                                    onToggle={toggleGoal}
                                                    onDelete={deleteGoal}
                                                />

                                            ))}

                                        </div>

                                    </section>

                                )}

                            </>

                        )}

                        {/* MY TASKS */}

                        {page === "tasks" && (

                            <section className="panel">

                                <div className="panel-heading">

                                    <div>
                                        <p className="eyebrow">
                                            YOUR NEXT STEPS
                                        </p>

                                        <h3>All tasks</h3>
                                    </div>

                                    <button
                                        className="primary-btn"
                                        onClick={() => setPage("addtask")}
                                    >
                                        ＋ New task
                                    </button>

                                </div>

                                {tasks.length ? (

                                    <div className="task-list">

                                        {tasks.map((t) => (

                                            <div
                                                className={`task-row ${
                                                    t.isCompleted
                                                        ? "task-done"
                                                        : ""
                                                }`}
                                                key={t._id}
                                            >

                                                <button
                                                    className={`check-circle ${
                                                        t.isCompleted
                                                            ? "checked"
                                                            : ""
                                                    }`}
                                                    onClick={() => toggleTask(t)}
                                                >
                                                    {t.isCompleted ? "✓" : ""}
                                                </button>

                                                <div className="task-detail">

                                                    <strong>{t.taskName}</strong>

                                                    <span>
                                                        Due {formatDate(t.dueDate)}
                                                        {" "}·{" "}
                                                        {goals.find(
                                                            (g) => g._id === (
                                                                typeof t.goalId === "object"
                                                                    ? t.goalId?._id
                                                                    : t.goalId
                                                            )
                                                        )?.title || "Goal"}
                                                    </span>

                                                </div>

                                                <span
                                                    className={`status ${
                                                        t.isCompleted
                                                            ? "done"
                                                            : "active"
                                                    }`}
                                                >
                                                    {t.isCompleted
                                                        ? "Completed"
                                                        : "Pending"}
                                                </span>

                                                <button
                                                    className="delete-btn"
                                                    onClick={() =>
                                                        deleteTask(t._id)
                                                    }
                                                    title="Delete task"
                                                >
                                                    ×
                                                </button>

                                            </div>

                                        ))}

                                    </div>

                                ) : (

                                    <Empty text="No tasks yet. Add a task to your plan." />

                                )}

                            </section>

                        )}

                        {/* ADD GOAL */}

                        {page === "addgoal" && (

                            <section className="panel form-panel">

                                <p className="eyebrow">
                                    START WITH A CLEAR TARGET
                                </p>

                                <h3>Create a new goal</h3>

                                <form
                                    className="data-form"
                                    onSubmit={addGoal}
                                >

                                    <label>
                                        Goal title

                                        <input
                                            required
                                            value={goalForm.title}
                                            onChange={(e) =>
                                                setGoalForm({
                                                    ...goalForm,
                                                    title: e.target.value
                                                })
                                            }
                                            placeholder="e.g. Learn MERN Stack"
                                        />
                                    </label>

                                    <label>
                                        Description

                                        <textarea
                                            required
                                            rows="4"
                                            value={goalForm.description}
                                            onChange={(e) =>
                                                setGoalForm({
                                                    ...goalForm,
                                                    description: e.target.value
                                                })
                                            }
                                            placeholder="What do you want to achieve?"
                                        />
                                    </label>

                                    <div className="form-row">

                                        <label>
                                            Start date

                                            <input
                                                required
                                                type="date"
                                                value={goalForm.startDate}
                                                onChange={(e) =>
                                                    setGoalForm({
                                                        ...goalForm,
                                                        startDate: e.target.value
                                                    })
                                                }
                                            />
                                        </label>

                                        <label>
                                            Deadline

                                            <input
                                                required
                                                type="date"
                                                min={goalForm.startDate}
                                                value={goalForm.deadline}
                                                onChange={(e) =>
                                                    setGoalForm({
                                                        ...goalForm,
                                                        deadline: e.target.value
                                                    })
                                                }
                                            />
                                        </label>

                                    </div>

                                    <div className="form-actions">

                                        <button
                                            type="button"
                                            className="outline-btn"
                                            onClick={() => setPage("goals")}
                                        >
                                            Cancel
                                        </button>

                                        <button
                                            className="primary-btn"
                                            type="submit"
                                        >
                                            Save goal
                                        </button>

                                    </div>

                                </form>

                            </section>

                        )}

                        {/* ADD TASK */}

                        {page === "addtask" && (

                            <section className="panel form-panel">

                                <p className="eyebrow">
                                    BREAK IT INTO SMALL STEPS
                                </p>

                                <h3>Add a new task</h3>

                                <form
                                    className="data-form"
                                    onSubmit={addTask}
                                >

                                    <label>
                                        Select goal

                                        <select
                                            required
                                            value={taskForm.goalId}
                                            onChange={(e) =>
                                                setTaskForm({
                                                    ...taskForm,
                                                    goalId: e.target.value
                                                })
                                            }
                                        >

                                            <option value="">
                                                Choose a goal
                                            </option>

                                            {goals.map((g) => (
                                                <option
                                                    key={g._id}
                                                    value={g._id}
                                                >
                                                    {g.title}
                                                </option>
                                            ))}

                                        </select>

                                    </label>

                                    <label>
                                        Task name

                                        <input
                                            required
                                            value={taskForm.taskName}
                                            onChange={(e) =>
                                                setTaskForm({
                                                    ...taskForm,
                                                    taskName: e.target.value
                                                })
                                            }
                                            placeholder="e.g. Complete React basics"
                                        />
                                    </label>

                                    <label>
                                        Due date

                                        <input
                                            required
                                            type="date"
                                            value={taskForm.dueDate}
                                            onChange={(e) =>
                                                setTaskForm({
                                                    ...taskForm,
                                                    dueDate: e.target.value
                                                })
                                            }
                                        />
                                    </label>

                                    <div className="form-actions">

                                        <button
                                            type="button"
                                            className="outline-btn"
                                            onClick={() => setPage("tasks")}
                                        >
                                            Cancel
                                        </button>

                                        <button
                                            className="primary-btn"
                                            type="submit"
                                            disabled={!goals.length}
                                        >
                                            Save task
                                        </button>

                                    </div>

                                    {!goals.length && (
                                        <p className="hint">
                                            Create a goal before adding a task.
                                        </p>
                                    )}

                                </form>

                            </section>

                        )}

                    </>

                )}

                <footer>
                    GoalTrack
                    <span>·</span>
                    Build consistency, celebrate progress.
                </footer>

            </main>

        </div>
    );
}

// Statistics Card
function Stat({ title, value, icon }) {
    return (
        <div className="stat-card">
            <span className="stat-icon">{icon}</span>

            <div>
                <p>{title}</p>
                <strong>{value}</strong>
            </div>
        </div>
    );
}

// Goal Row
function GoalRow({ goal, count, onToggle, onDelete }) {
    return (
        <div className="goal-row">

            <div className="goal-icon">◎</div>

            <div className="goal-detail">

                <strong>{goal.title}</strong>

                <span>{goal.description}</span>

                <small>
                    {count} task{count === 1 ? "" : "s"}
                    {" "}· Deadline {formatDate(goal.deadline)}
                </small>

            </div>

            <span
                className={`status ${
                    goal.status === "Completed"
                        ? "done"
                        : "active"
                }`}
            >
                {goal.status}
            </span>

            <button
                className="text-btn"
                onClick={() => onToggle(goal)}
            >
                {goal.status === "Completed"
                    ? "Reopen"
                    : "Complete"}
            </button>

            <button
                className="delete-btn"
                onClick={() => onDelete(goal._id)}
                title="Delete goal"
            >
                ×
            </button>

        </div>
    );
}

// Empty State
function Empty({ text }) {
    return (
        <div className="empty-state">
            <div>✧</div>
            <p>{text}</p>
        </div>
    );
}

// Date Formatter
function formatDate(value) {
    if (!value) return "Not set";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? "Not set"
        : date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
}

export default App;
