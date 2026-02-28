/**
 * pages.config.js - Page routing configuration
 * 
 * This file is AUTO-GENERATED. Do not add imports or modify PAGES manually.
 * Pages are auto-registered when you create files in the ./pages/ folder.
 * 
 * THE ONLY EDITABLE VALUE: mainPage
 * This controls which page is the landing page (shown when users visit the app).
 * 
 * Example file structure:
 * 
 *   import HomePage from './pages/HomePage';
 *   import Dashboard from './pages/Dashboard';
 *   import Settings from './pages/Settings';
 *   
 *   export const PAGES = {
 *       "HomePage": HomePage,
 *       "Dashboard": Dashboard,
 *       "Settings": Settings,
 *   }
 *   
 *   export const pagesConfig = {
 *       mainPage: "HomePage",
 *       Pages: PAGES,
 *   };
 * 
 * Example with Layout (wraps all pages):
 *
 *   import Home from './pages/Home';
 *   import Settings from './pages/Settings';
 *   import __Layout from './Layout.jsx';
 *
 *   export const PAGES = {
 *       "Home": Home,
 *       "Settings": Settings,
 *   }
 *
 *   export const pagesConfig = {
 *       mainPage: "Home",
 *       Pages: PAGES,
 *       Layout: __Layout,
 *   };
 *
 * To change the main page from HomePage to Dashboard, use find_replace:
 *   Old: mainPage: "HomePage",
 *   New: mainPage: "Dashboard",
 *
 * The mainPage value must match a key in the PAGES object exactly.
 */
import BoardSelect from './pages/BoardSelect';
import Career from './pages/Career';
import Dashboard from './pages/Dashboard';
import Quiz from './pages/Quiz';
import StudyPlanner from './pages/StudyPlanner';
import Welcome from './pages/Welcome';
import Mentor from './pages/Mentor';
import Profile from './pages/Profile';
import Subjects from './pages/Subjects';
import SubjectQuiz from './pages/SubjectQuiz';
import __Layout from './Layout.jsx';


export const PAGES = {
    "BoardSelect": BoardSelect,
    "Career": Career,
    "Dashboard": Dashboard,
    "Quiz": Quiz,
    "StudyPlanner": StudyPlanner,
    "Welcome": Welcome,
    "Mentor": Mentor,
    "Profile": Profile,
    "Subjects": Subjects,
    "SubjectQuiz": SubjectQuiz,
}

export const pagesConfig = {
    mainPage: "Welcome",
    Pages: PAGES,
    Layout: __Layout,
};