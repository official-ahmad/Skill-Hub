import { useState, useEffect, useRef, useCallback } from "react";
import toast from "react-hot-toast";
import Swal from "sweetalert2";
import Header from "./components/Header";
import MobileMenu from "./components/MobileMenu";
import Login from "./components/pages/Login";
import Home from "./components/pages/Home";
import CoursesCatalog from "./components/pages/CoursesCatalog";
import CourseDetail from "./components/pages/CourseDetail";
import CourseRoom from "./components/pages/CourseRoom";
import Leaderboard from "./components/pages/Leaderboard";
import Profile from "./components/pages/Profile";
import MyLearning from "./components/pages/MyLearning";
import {
  clearToken,
  getCourses,
  getLeaderboard,
  getMe,
  getProgress,
  getToken,
  migrateLegacyProgress,
  resetProgress,
  saveNote,
  saveProgress,
  saveToken,
  updateProfile,
  logoutUser,
  getActiveAnnouncement,
  getCertificates,
  getAdminSession,
  getCourse,
} from "./api";
import AdminDashboard from "./components/pages/AdminDashboard";
import QueriesPage from "./components/pages/QueriesPage";
import VerificationPage from "./components/pages/VerificationPage";
import ErrorBoundary from "./components/ErrorBoundary";
import { getSafeErrorMessage } from "./utils/errorMessage";
import { getLessonCount } from "./utils/courseUtils";

const validRoomViews = new Set(["watch", "quiz", "marathon", "no_quiz", "result"]);
const validNavigationTabs = new Set([
  "home",
  "courses",
  "leaderboard",
  "dash",
  "profile",
  "queries",
]);

function normalizeLesson(lesson) {
  const isTuple = Array.isArray(lesson);
  const title = isTuple ? lesson[0] : lesson?.title;
  const video = isTuple ? lesson[1] : lesson?.video;
  const questions = isTuple ? lesson[2] : lesson?.questions;
  const safeQuestions = Array.isArray(questions)
    ? questions.flatMap((question) => {
        if (Array.isArray(question)) {
          return typeof question[0] === "string" && Array.isArray(question[1])
            ? [[question[0], question[1].map((option) => String(option ?? ""))]]
            : [];
        }
        return question && typeof question.question === "string" && Array.isArray(question.options)
          ? [[question.question, question.options.map((option) => String(option ?? ""))]]
          : [];
      })
    : [];
  return [
    typeof title === "string" ? title : "Lesson unavailable",
    typeof video === "string" ? video : "",
    safeQuestions,
  ];
}

function mapCourse(course) {
  if (!course || typeof course !== "object") return null;
  const lessons = Array.isArray(course.lessons)
    ? course.lessons
    : Array.isArray(course.v)
      ? course.v
      : Array.isArray(course.course?.lessons)
        ? course.course.lessons
        : [];
  const lessonCount = getLessonCount(course);
  return {
    ...course,
    id: String(course._id ?? course.id ?? ""),
    t: typeof course.title === "string"
      ? course.title
      : typeof course.t === "string"
        ? course.t
        : "Course",
    cat: typeof course.category === "string"
      ? course.category
      : typeof course.cat === "string"
        ? course.cat
        : "General",
    ic: course.icon || course.ic,
    c: course.colorIndex ?? course.c ?? 0,
    by: typeof course.instructor === "string"
      ? course.instructor
      : typeof course.by === "string"
        ? course.by
        : "SkillHub",
    lessonCount,
    totalLessons: lessonCount,
    v: lessons.map(normalizeLesson),
  };
}

export default function App() {
  const cachedProfile = (() => {
    try {
      return JSON.parse(localStorage.getItem("sh_profile") || "null");
    } catch {
      return null;
    }
  })();
  const [currentUser, setCurrentUser] = useState(() => {
    return getToken() ? localStorage.getItem("sh_user") || null : null;
  });
  const [isHydrating, setIsHydrating] = useState(() => Boolean(getToken()));

  const initialRoom = (() => {
    if (!getToken()) return null;
    try {
      const saved = JSON.parse(
        localStorage.getItem("sh_active_course_room") || "null",
      );
      if (
        !saved ||
        typeof saved.courseId !== "string" ||
        !saved.courseId.trim() ||
        !Number.isInteger(saved.index) ||
        saved.index < 0 ||
        !validRoomViews.has(saved.viewState)
      ) return null;
      return {
        courseId: saved.courseId,
        index: saved.index,
        viewState: saved.viewState,
        attemptId: typeof saved.attemptId === "string" ? saved.attemptId : "",
      };
    } catch {
      return null;
    }
  })();
  const initialRoomRef = useRef(initialRoom);
  const savedNavigation = (() => {
    const saved = window.history.state?.skillhubView;
    if (!saved || !validNavigationTabs.has(saved.tab)) return null;
    const courseId =
      typeof saved.courseId === "string" && saved.courseId.trim()
        ? saved.courseId
        : null;
    const inRoom = Boolean(saved.inCourseRoom && courseId);
    return {
      tab: saved.tab,
      courseId,
      inCourseRoom: inRoom,
      room: inRoom && saved.room && typeof saved.room === "object"
        ? saved.room
        : null,
    };
  })();
  const initialNavigation = initialRoom
    ? {
        tab: "courses",
        courseId: initialRoom.courseId,
        inCourseRoom: true,
        room: initialRoom,
      }
    : savedNavigation || {
        tab: "home",
        courseId: null,
        inCourseRoom: false,
        room: null,
      };
  const initialNavigationRef = useRef(initialNavigation);
  const [currentTab, setCurrentTab] = useState(initialNavigation.tab);
  const [selectedCourseId, setSelectedCourseId] = useState(
    initialNavigation.courseId,
  );
  const [inCourseRoom, setInCourseRoom] = useState(
    initialNavigation.inCourseRoom,
  );
  const navigationRef = useRef(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedLevel, setSelectedLevel] = useState("All");
  const [selectedSort, setSelectedSort] = useState("Default");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const [theme, setTheme] = useState(() => {
    return localStorage.getItem("sh_theme") || "dark";
  });

  const [userProgress, setUserProgress] = useState({});
  const [userNotes, setUserNotes] = useState({});
  const [courses, setCourses] = useState([]);
  const [detailedCourse, setDetailedCourse] = useState(null);
  const [profile, setProfile] = useState(cachedProfile);
  const [usersData, setUsersData] = useState({});

  const [allScoresCache, setAllScoresCache] = useState({});
  const [adminSession, setAdminSession] = useState(false);
  const [announcement, setAnnouncement] = useState(null);
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);
  const [totalXPOverride, setTotalXPOverride] = useState(null);
  const [statusBanner, setStatusBanner] = useState(null);

  useEffect(() => {
    const openAdmin = () => setAdminSession(true);
    window.addEventListener("skillhub-admin-login", openAdmin);
    return () => window.removeEventListener("skillhub-admin-login", openAdmin);
  }, [currentUser]);

  useEffect(() => {
    const adminToken = localStorage.getItem("sh_admin_token");
    if (!adminToken) return;
    let active = true;
    getAdminSession()
      .then(() => {
        if (active) setAdminSession(true);
      })
      .catch(() => {
        if (active) setAdminSession(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("sh_theme", theme);
  }, [theme]);

  useEffect(() => {
    if (!statusBanner) return undefined;
    const timeout = window.setTimeout(() => setStatusBanner(null), 5000);
    return () => window.clearTimeout(timeout);
  }, [statusBanner]);

  useEffect(() => {
    if (!currentUser) return;
    let active = true;
    getActiveAnnouncement()
      .then((data) => {
        if (!active) return;
        const next = data?.announcement || null;
        setAnnouncement(next);
        setAnnouncementDismissed(
          next
            ? localStorage.getItem("sh_notice_dismissed") === next._id
            : false,
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    let active = true;
    getCertificates()
      .then((data) => {
        if (active) setTotalXPOverride(Number(data.xp || 0));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [currentUser]);

  useEffect(() => {
    let active = true;
    getCourses()
      .then((items) => {
        if (!active) return;
        const mapped = items.map(mapCourse).filter(Boolean);
        setCourses(mapped);
        const savedRoom = initialRoomRef.current;
        if (savedRoom?.courseId) {
          const found = mapped.find(
            (course) => course.id === savedRoom.courseId,
          );
          if (found) {
            setSelectedCourseId(found.id);
            setInCourseRoom(true);
            getCourse(found.id)
              .then((course) => {
                if (!active) return;
                setDetailedCourse(mapCourse(course));
              })
              .catch(() => {});
          } else {
            localStorage.removeItem("sh_active_course_room");
            setSelectedCourseId(null);
            setInCourseRoom(false);
          }
        } else if (initialNavigationRef.current.courseId) {
          getCourse(initialNavigationRef.current.courseId)
            .then((course) => {
              if (!active) return;
              setDetailedCourse(mapCourse(course));
            })
            .catch((error) =>
              toast.error(getSafeErrorMessage(error, "Could not load course")),
            );
        }
      })
      .catch((error) => console.error("Could not load courses:", getSafeErrorMessage(error)));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!getToken()) return;
    let active = true;
    Promise.all([getMe(), getProgress(), getLeaderboard()])
      .then(([me, progress, leaderboard]) => {
        if (!active) return;
        setProfile(me.user);
        localStorage.setItem("sh_profile", JSON.stringify(me.user));
        setUserProgress(progress.progress || {});
        setUserNotes(progress.notes || {});
        setAllScoresCache(
          Object.fromEntries(leaderboard.map((entry) => [entry.id, entry])),
        );
        setUsersData(
          Object.fromEntries(
            leaderboard.map((entry) => [
              entry.id,
              { ...entry, name: entry.name },
            ]),
          ),
        );
      })
      .catch((error) => {
        console.warn("Session could not be restored:", getSafeErrorMessage(error));
        if (error.status === 401) {
          clearToken();
          localStorage.removeItem("sh_user");
          localStorage.removeItem("sh_profile");
          setCurrentUser(null);
          setProfile(null);
        }
      })
      .finally(() => {
        if (active) setIsHydrating(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleLoginSuccess = (token, userProfile) => {
    const previousUid = localStorage.getItem("sh_user");
    let legacyData = {};
    if (previousUid) {
      try {
        legacyData = {
          progress: JSON.parse(
            localStorage.getItem(`sh_prog_${previousUid}`) || "{}",
          ),
          notes: JSON.parse(
            localStorage.getItem(`sh_notes_${previousUid}`) || "{}",
          ),
        };
      } catch (error) {
        console.warn("Legacy learning data could not be read:", getSafeErrorMessage(error));
      }
    }
    saveToken(token);
    setProfile(userProfile);
    localStorage.setItem("sh_profile", JSON.stringify(userProfile));
    const uid = userProfile._id;
    localStorage.setItem("sh_user", uid);
    setCurrentUser(uid);
    setIsHydrating(false);
    const importData = previousUid
      ? migrateLegacyProgress(legacyData).catch((error) => {
          const message = getSafeErrorMessage(error);
          if (!message.includes("already been imported"))
            console.warn("Legacy learning data import failed:", message);
          return null;
        })
      : Promise.resolve(null);
    importData
      .then(() => getProgress())
      .then((progress) => {
        setUserProgress(progress.progress || {});
        setUserNotes(progress.notes || {});
      })
      .catch((error) => console.error("Could not refresh progress:", getSafeErrorMessage(error)));
    getLeaderboard()
      .then((entries) => {
        setAllScoresCache(
          Object.fromEntries(entries.map((entry) => [entry.id, entry])),
        );
        setUsersData(
          Object.fromEntries(entries.map((entry) => [entry.id, entry])),
        );
      })
      .catch((error) => console.error("Could not refresh leaderboard:", getSafeErrorMessage(error)));

    navigateTo({ tab: "home" }, { replace: true });
    try {
      const activeRoom = JSON.parse(
        localStorage.getItem("sh_active_course_room") || "null",
      );
      const activeCourse = activeRoom
        ? courses.find((course) => course.id === activeRoom.courseId)
        : null;
      if (activeRoom?.viewState === "quiz") {
        setStatusBanner({
          title: "Quiz pending",
          text: `${activeCourse?.t || "Your course"} · lesson ${
            activeRoom.index + 1
          }`,
        });
      } else if (activeCourse) {
        setStatusBanner({
          title: "Learning status",
          text: `${activeCourse.t} · lesson ${(activeRoom.index || 0) + 1}`,
        });
      } else {
        setStatusBanner({
          title: `Welcome back, ${userProfile.name}!`,
        });
      }
    } catch {
      setStatusBanner({
        title: "Welcome back",
      });
    }
    // toast.success(
    //   userProfile?.name ? `Welcome back, ${userProfile.name}!` : "Signed in successfully",
    // );
  };

  const handleLogout = () => {
    let activeRoom = null;
    try {
      activeRoom = JSON.parse(
        localStorage.getItem("sh_active_course_room") || "null",
      );
    } catch {
      activeRoom = null;
    }
    const roomCourse =
      activeRoom &&
      (detailedCourse?.id === activeRoom.courseId
        ? detailedCourse
        : courses.find((course) => course.id === activeRoom.courseId));
    const roomIndex = activeRoom?.index || 0;
    const roomCompleted = roomCourse ? userProgress[roomCourse.id] || 0 : 0;
    const roomHasIncompleteQuiz =
      activeRoom?.viewState === "quiz" || activeRoom?.viewState === "result";
    const roomHasIncompleteLesson =
      roomCourse &&
      activeRoom &&
      activeRoom.viewState === "watch" &&
      roomCompleted <= roomIndex;
    const pendingLabel =
      activeRoom?.viewState === "quiz"
        ? `pending quiz for “${roomCourse?.t || "your course"}”`
        : roomHasIncompleteLesson
        ? `incomplete lesson ${roomIndex + 1} in “${
            roomCourse?.t || "your course"
          }”`
        : roomHasIncompleteQuiz
        ? `pending quiz for “${roomCourse?.t || "your course"}”`
        : "";

    const performLogout = () => {
      logoutUser().catch((error) =>
        toast.error(
          getSafeErrorMessage(error, "Could not confirm logout with the server"),
        ),
      );
      setCurrentUser(null);
      setProfile(null);
      clearToken();
      localStorage.removeItem("sh_user");
      localStorage.removeItem("sh_profile");
      localStorage.removeItem("sh_active_course_room");
      navigateTo({ tab: "home" }, { replace: true });
      setIsMobileMenuOpen(false);
      setStatusBanner(null);
      toast.success("Logged out successfully");
    };

    if (pendingLabel) {
      Swal.fire({
        title: "Incomplete learning activity",
        text: `You have ${pendingLabel}.`,
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Logout anyway",
        cancelButtonText: "Continue learning",
        reverseButtons: true,
        background: theme === "dark" ? "#0f172a" : "#ffffff",
        color: theme === "dark" ? "#f1f5f9" : "#0f172a",
        confirmButtonColor: "#ef4444",
        cancelButtonColor: "#6366f1",
        customClass: {
          popup: "skillhub-swal",
          confirmButton: "skillhub-swal-confirm",
          cancelButton: "skillhub-swal-cancel",
        },
      }).then((result) => {
        if (result.isConfirmed) {
          performLogout();
          return;
        }
        if (
          result.dismiss === Swal.DismissReason.cancel &&
          activeRoom?.courseId
        ) {
          navigateTo(
            {
              tab: "courses",
              courseId: activeRoom.courseId,
              inCourseRoom: true,
              room: activeRoom,
            },
            { replace: true },
          );
        }
      });
      return;
    }

    Swal.fire({
      title: "Are you sure you want to log out?",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Log out",
      cancelButtonText: "Cancel",
      reverseButtons: true,
      background: theme === "dark" ? "#0f172a" : "#ffffff",
      color: theme === "dark" ? "#f1f5f9" : "#0f172a",
      confirmButtonColor: "#6366f1",
      cancelButtonColor: theme === "dark" ? "#334155" : "#e2e8f0",
      customClass: {
        popup: "skillhub-swal",
        confirmButton: "skillhub-swal-confirm",
        cancelButton: "skillhub-swal-cancel",
      },
    }).then((result) => {
      if (!result.isConfirmed) return;
      performLogout();
    });
  };

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  };

  const handleNavigate = (tab) => {
    localStorage.removeItem("sh_active_course_room");
    navigateTo({ tab });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleBackToCourseDetails = () => {
    localStorage.removeItem("sh_active_course_room");
    goBackWithinApp({
      tab: "courses",
      courseId: selectedCourseId,
      inCourseRoom: false,
    });
  };

  const loadDetailedCourse = useCallback(async (courseId) => {
    setDetailedCourse(null);
    try {
      const course = await getCourse(courseId);
      setDetailedCourse(mapCourse(course));
    } catch (error) {
      toast.error(getSafeErrorMessage(error, "Could not load course"));
    }
  }, []);

  const navigateTo = (target, { replace = false } = {}) => {
    const courseId =
      typeof target.courseId === "string" && target.courseId.trim()
        ? target.courseId
        : null;
    const view = {
      tab: validNavigationTabs.has(target.tab) ? target.tab : "home",
      courseId,
      inCourseRoom: Boolean(target.inCourseRoom && courseId),
      room: target.room || null,
    };
    const currentDepth = Number(
      window.history.state?.skillhubDepth ?? navigationRef.current?.depth ?? 0,
    );
    const depth = replace ? currentDepth : currentDepth + 1;
    const historyState = {
      ...(window.history.state || {}),
      skillhubNavigation: true,
      skillhubDepth: depth,
      skillhubView: view,
    };
    if (replace) {
      window.history.replaceState(historyState, "", window.location.href);
    } else {
      window.history.pushState(historyState, "", window.location.href);
    }
    navigationRef.current = { ...view, depth };
    setCurrentTab(view.tab);
    setSelectedCourseId(view.courseId);
    setInCourseRoom(view.inCourseRoom);
    setIsMobileMenuOpen(false);
  };

  const handleRoomStateChange = useCallback((room) => {
    const state = window.history.state;
    const view = state?.skillhubView;
    if (
      !state?.skillhubNavigation ||
      !view?.inCourseRoom ||
      view.courseId !== room.courseId
    ) return;
    const nextView = { ...view, room };
    window.history.replaceState(
      { ...state, skillhubView: nextView },
      "",
      window.location.href,
    );
    navigationRef.current = {
      ...nextView,
      depth: Number(state.skillhubDepth) || 0,
    };
  }, []);

  useEffect(() => {
    const existing = window.history.state || {};
    const initialRoute = initialNavigationRef.current;
    const view = {
      tab: initialRoute.tab,
      courseId: initialRoute.courseId,
      inCourseRoom: initialRoute.inCourseRoom,
      room: initialRoute.room,
    };
    const depth = Number(existing.skillhubDepth) || 0;
    const initialized = {
      ...existing,
      skillhubNavigation: true,
      skillhubDepth: depth,
      skillhubView: view,
    };
    window.history.replaceState(initialized, "", window.location.href);
    navigationRef.current = { ...view, depth };

    const handlePopState = (event) => {
      const savedView = event.state?.skillhubView;
      if (
        !event.state?.skillhubNavigation ||
        !savedView ||
        !validNavigationTabs.has(savedView.tab)
      ) return;
      const courseId =
        typeof savedView.courseId === "string" && savedView.courseId.trim()
          ? savedView.courseId
          : null;
      const nextView = {
        tab: savedView.tab,
        courseId,
        inCourseRoom: Boolean(savedView.inCourseRoom && courseId),
        room: savedView.room || null,
      };
      if (
        nextView.inCourseRoom &&
        nextView.room?.courseId === nextView.courseId
      ) {
        localStorage.setItem(
          "sh_active_course_room",
          JSON.stringify(nextView.room),
        );
      } else {
        localStorage.removeItem("sh_active_course_room");
      }
      navigationRef.current = {
        ...nextView,
        depth: Number(event.state.skillhubDepth) || 0,
      };
      setCurrentTab(nextView.tab);
      setSelectedCourseId(nextView.courseId);
      setInCourseRoom(nextView.inCourseRoom);
      setIsMobileMenuOpen(false);
      if (nextView.courseId) loadDetailedCourse(nextView.courseId);
      else setDetailedCourse(null);
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [
    loadDetailedCourse,
  ]);

  const goBackWithinApp = (fallback) => {
    const state = window.history.state;
    if (
      state?.skillhubNavigation &&
      Number(state.skillhubDepth) > 0 &&
      window.history.state.skillhubView
    ) {
      window.history.back();
      return;
    }
    navigateTo(fallback, { replace: true });
  };

  const handleSelectCourse = (courseId) => {
    localStorage.removeItem("sh_active_course_room");
    navigateTo({ tab: "courses" }, { replace: true });
    navigateTo({ tab: "courses", courseId });
    loadDetailedCourse(courseId);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleStartCourse = (courseId) => {
    navigateTo({ tab: "courses", courseId, inCourseRoom: true });
    loadDetailedCourse(courseId);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleUpdateProgress = (courseId, count, persist = true) => {
    if (!currentUser) return;

    const updated = { ...userProgress, [courseId]: count };
    setUserProgress(updated);
    const sync = persist ? saveProgress(courseId, count) : Promise.resolve();
    sync
      .then(() => getLeaderboard())
      .then((entries) =>
        setAllScoresCache(
          Object.fromEntries(entries.map((entry) => [entry.id, entry])),
        ),
      )
      .catch((err) => console.warn("Progress sync failed:", getSafeErrorMessage(err)));
  };

  const handleSaveNote = (courseId, index, text) => {
    if (!currentUser) return;

    const key = `${courseId}_${index}`;
    const updated = { ...userNotes, [key]: text };
    setUserNotes(updated);
    saveNote(courseId, index, text).catch((err) =>
      console.warn("Note sync failed:", getSafeErrorMessage(err)),
    );
  };

  const handleResetProgress = () => {
    if (!currentUser) return;
    setUserProgress({});
    resetProgress()
      .then(() => getLeaderboard())
      .then((entries) => {
        setAllScoresCache(
          Object.fromEntries(entries.map((entry) => [entry.id, entry])),
        );
        toast.success("Learning progress reset");
      })
      .catch((error) =>
        toast.error(getSafeErrorMessage(error, "Could not reset progress")),
      );
  };

  const handleProfileUpdate = async (changes) => {
    const result = await updateProfile(changes);
    setProfile(result.user);
  };

  const totalPassedVideos = Object.values(userProgress).reduce(
    (acc, val) => acc + (Number(val) || 0),
    0,
  );
  const totalXP = totalXPOverride ?? totalPassedVideos * 50;

  const verificationMatch = window.location.pathname.match(
    /^\/verify\/([^/]+)\/?$/,
  );
  if (verificationMatch)
    return (
      <VerificationPage
        certificateId={decodeURIComponent(verificationMatch[1])}
      />
    );

  if (adminSession) {
    return <AdminDashboard onExit={() => setAdminSession(false)} />;
  }

  if (isHydrating) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-950 dark:bg-slate-950 dark:text-slate-50">
        <header className="sticky top-0 z-40 h-16 border-b border-slate-200/70 bg-white/80 px-5 dark:border-slate-800/80 dark:bg-slate-950/80">
          <div className="mx-auto flex h-full max-w-[1600px] items-center gap-3">
            <span className="h-9 w-9 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
            <span className="h-5 w-24 animate-pulse rounded-md bg-slate-200 dark:bg-slate-800" />
            <span className="ml-auto h-10 w-10 animate-pulse rounded-full bg-slate-200 dark:bg-slate-800" />
          </div>
        </header>
        <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6">
          <div className="h-10 w-56 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="h-52 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
              />
            ))}
          </div>
        </main>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <Login
        onLoginSuccess={handleLoginSuccess}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />
    );
  }

  const selectedCourse =
    detailedCourse && String(detailedCourse.id) === String(selectedCourseId)
      ? detailedCourse
      : courses.find((c) => String(c.id) === String(selectedCourseId));

  return (
    <div className="min-h-screen bg-slate-50 text-slate-950 transition-colors dark:bg-slate-950 dark:text-slate-50">
      <Header
        profile={profile}
        isHydrating={isHydrating}
        totalXP={totalXP}
        currentTab={currentTab}
        onNavigate={handleNavigate}
        searchQuery={searchQuery}
        onSearchChange={(q) => {
          setSearchQuery(q);
          if (currentTab !== "courses")
            navigateTo({ tab: "courses" }, { replace: true });
        }}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onLogout={handleLogout}
        onToggleMobileMenu={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
      />

      <MobileMenu
        isOpen={isMobileMenuOpen}
        onNavigate={handleNavigate}
        onLogout={handleLogout}
      />

      {announcement && !announcementDismissed && (
        <div
          className="mx-3 mt-4 grid min-h-14 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 to-white px-4 py-2 shadow-sm dark:border-indigo-500/30 dark:from-indigo-500/10 dark:to-slate-950 sm:mx-6 lg:mx-auto lg:max-w-[1380px]"
          role="status"
        >
          <strong className="text-xs font-semibold uppercase tracking-wide text-indigo-700 dark:text-indigo-300">
            Class notice
          </strong>
          <span className="min-w-0 text-sm text-slate-700 dark:text-slate-200">
            {announcement.message}
          </span>
          <button
            type="button"
            aria-label="Dismiss announcement"
            onClick={() => {
              localStorage.setItem("sh_notice_dismissed", announcement._id);
              setAnnouncementDismissed(true);
            }}
          >
            ×
          </button>
        </div>
      )}

      {statusBanner && (
        <div
          role="status"
          className="fixed left-1/2 top-20 z-[70] flex w-[calc(100%-24px)] max-w-md -translate-x-1/2 items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl dark:border-slate-800 dark:bg-slate-950"
        >
          <div className="min-w-0 flex-1">
            <strong className="block text-sm">{statusBanner.title}</strong>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {statusBanner.text}
            </p>
          </div>
          <button
            type="button"
            aria-label="Dismiss status"
            onClick={() => setStatusBanner(null)}
            className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            ×
          </button>
        </div>
      )}

      <main className="mx-auto min-h-[calc(100vh-128px)] max-w-[1440px] px-3 py-6 sm:px-6 sm:py-8 lg:px-8">
        <ErrorBoundary
          key={selectedCourseId ? `course-${selectedCourseId}-${inCourseRoom ? "room" : "detail"}` : `tab-${currentTab}`}
          onBack={() => handleNavigate("courses")}
        >
        {selectedCourseId ? (
          inCourseRoom ? (
            <CourseRoom
              key={selectedCourseId || "course-loading"}
              course={selectedCourse}
              userProgress={userProgress}
              userNotes={userNotes}
              user={profile}
              totalPassed={totalPassedVideos}
              onBackToDetails={handleBackToCourseDetails}
              onUpdateProgress={handleUpdateProgress}
              onSaveNote={handleSaveNote}
              onNavigate={handleNavigate}
              onRoomStateChange={handleRoomStateChange}
            />
          ) : (
            <CourseDetail
              course={selectedCourse}
              courses={courses}
              userProgress={userProgress}
              onBack={() => {
                localStorage.removeItem("sh_active_course_room");
                goBackWithinApp({ tab: "courses" });
              }}
              onStartCourse={handleStartCourse}
            />
          )
        ) : (
          <>
            {currentTab === "home" && (
              <Home
                courses={courses}
                isHydrating={isHydrating}
                currentUser={currentUser}
                usersData={usersData}
                userProfile={profile}
                userProgress={userProgress}
                onSelectCourse={handleSelectCourse}
                onNavigate={handleNavigate}
                onCategorySelect={(cat) => {
                  setSelectedCategory(cat);
                  navigateTo({ tab: "courses" }, { replace: true });
                }}
                onSearchSubmit={(q) => {
                  setSearchQuery(q);
                  navigateTo({ tab: "courses" }, { replace: true });
                }}
              />
            )}

            {currentTab === "courses" && (
              <CoursesCatalog
                courses={courses}
                userProgress={userProgress}
                searchQuery={searchQuery}
                selectedCategory={selectedCategory}
                selectedLevel={selectedLevel}
                selectedSort={selectedSort}
                onCategoryChange={setSelectedCategory}
                onLevelChange={setSelectedLevel}
                onSortChange={setSelectedSort}
                onSelectCourse={handleSelectCourse}
              />
            )}

            {currentTab === "leaderboard" && (
              <Leaderboard
                currentUser={currentUser}
                usersData={usersData}
                userProgress={userProgress}
                allScoresCache={allScoresCache}
              />
            )}

            {currentTab === "dash" && (
              <MyLearning
                courses={courses}
                usersData={usersData}
                currentUser={currentUser}
                userProfile={profile}
                userProgress={userProgress}
                onSelectCourse={handleSelectCourse}
                onNavigate={handleNavigate}
              />
            )}

            {currentTab === "profile" && (
              <Profile
                courses={courses}
                usersData={usersData}
                userProfile={profile}
                onUpdateProfile={handleProfileUpdate}
                key={profile?._id || "profile"}
                currentUser={currentUser}
                userProgress={userProgress}
                allScoresCache={allScoresCache}
                onSelectCourse={handleSelectCourse}
                onResetProgress={handleResetProgress}
                onNavigate={handleNavigate}
              />
            )}
            {currentTab === "queries" && <QueriesPage />}
          </>
        )}
        </ErrorBoundary>
      </main>
      <footer className="px-6 py-5 text-center text-xs text-slate-400 dark:text-slate-500">
        Skillhub Team
      </footer>
    </div>
  );
}
