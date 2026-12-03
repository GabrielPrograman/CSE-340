import bcrypt from 'bcrypt';
import { createUser, authenticateUser, getAllUsers } from '../models/users.js';
import { getProjectsByVolunteerUserId } from '../models/volunteers.js';

const showUserRegistrationForm = (req, res) => {
    res.render('register', {
        pageTitle: 'Register',
        title: 'Register'
    });
};

const processUserRegistrationForm = async (req, res) => {
    const { name, email, password } = req.body;

    try {
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);

        await createUser(name, email, passwordHash);

        req.flash('success', 'Registration successful! Please log in.');
        res.redirect('/');
    } catch (error) {
        console.error('Error registering user:', error);
        req.flash('error', 'An error occurred during registration. Please try again.');
        res.redirect('/register');
    }
};

const showLoginForm = (req, res) => {
    res.render('login', {
        pageTitle: 'Login',
        title: 'Login'
    });
};

const processLoginForm = async (req, res) => {
    const { email, password } = req.body;

    try {
        const user = await authenticateUser(email, password);
        if (user) {
            req.session.user = user;
            req.flash('success', 'Login successful!');

            if (res.locals.NODE_ENV === 'development') {
                console.log('User logged in:', user);
            }

            res.redirect('/dashboard');
        } else {
            req.flash('error', 'Invalid email or password.');
            res.redirect('/login');
        }
    } catch (error) {
        console.error('Error during login:', error);
        req.flash('error', 'An error occurred during login. Please try again.');
        res.redirect('/login');
    }
};

const processLogout = async (req, res) => {
    if (req.session && req.session.user) {
        delete req.session.user;
    }

    req.flash('success', 'Logout successful!');
    res.redirect('/login');
};

const requireLogin = (req, res, next) => {
    if (!req.session || !req.session.user) {
        req.flash('error', 'You must be logged in to access that page.');
        return res.redirect('/login');
    }
    next();
};

const requireRole = (role) => {
    return (req, res, next) => {
        if (!req.session || !req.session.user) {
            req.flash('error', 'You must be logged in to access that page.');
            return res.redirect('/login');
        }

        if (req.session.user.role_name !== role) {
            req.flash('error', 'You do not have permission to access this page.');
            return res.redirect('/');
        }

        next();
    };
};

const requireAdmin = (req, res, next) => {
    if (!req.session || !req.session.user) {
        req.flash('error', 'You must be logged in to access that page.');
        return res.redirect('/login');
    }

    if (req.session.user.role_name !== 'admin') {
        req.flash('error', 'Admin access is required to view all users.');
        return res.redirect('/dashboard');
    }

    next();
};

const showDashboard = async (req, res) => {
    try {
        const user = req.session.user;
        const volunteerProjects = await getProjectsByVolunteerUserId(user.user_id);

        res.render('dashboard', {
            pageTitle: 'Dashboard',
            title: 'Dashboard',
            name: user.name,
            email: user.email,
            volunteerProjects
        });
    } catch (error) {
        console.error('Error loading dashboard:', error);
        req.flash('error', 'Unable to load dashboard details.');
        res.redirect('/');
    }
};

const showUsersPage = async (req, res) => {
    try {
        const usersList = await getAllUsers();
        res.render('users', {
            pageTitle: 'Registered Users',
            title: 'Registered Users',
            usersList
        });
    } catch (error) {
        console.error('Error fetching users:', error);
        req.flash('error', 'Unable to load users list.');
        res.redirect('/dashboard');
    }
};

export {
    showUserRegistrationForm,
    processUserRegistrationForm,
    showLoginForm,
    processLoginForm,
    processLogout,
    requireLogin,
    requireRole,
    requireAdmin,
    showDashboard,
    showUsersPage
};