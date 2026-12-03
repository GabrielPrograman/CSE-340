import { body, validationResult } from 'express-validator';
import {
    getUpcomingProjects,
    getProjectDetails,
    createProject,
    updateProject
} from '../models/projects.js';
import { getCategoriesByProjectId } from '../models/categories.js';
import { getAllOrganizations } from '../models/organizations.js';
import {
    addVolunteer,
    removeVolunteer,
    isUserVolunteering
} from '../models/volunteers.js';

const NUMBER_OF_UPCOMING_PROJECTS = 5;

const projectValidation = [
    body('title')
        .trim()
        .notEmpty().withMessage('Title is required')
        .isLength({ min: 3, max: 200 }).withMessage('Title must be between 3 and 200 characters')
        .escape(),
    body('description')
        .trim()
        .notEmpty().withMessage('Description is required')
        .isLength({ max: 1000 }).withMessage('Description must be less than 1000 characters')
        .escape(),
    body('location')
        .trim()
        .notEmpty().withMessage('Location is required')
        .isLength({ max: 200 }).withMessage('Location must be less than 200 characters')
        .escape(),
    body('date')
        .notEmpty().withMessage('Date is required')
        .isISO8601().withMessage('Date must be a valid date format'),
    body('organizationId')
        .notEmpty().withMessage('Organization is required')
        .isInt().withMessage('Organization must be a valid integer')
];

const showProjectsPage = async (req, res) => {
    try {
        const projects = await getUpcomingProjects(NUMBER_OF_UPCOMING_PROJECTS);
        const pageTitle = 'Upcoming Service Projects';
        res.render('projects', { pageTitle, projects });
    } catch (error) {
        console.error('Error fetching upcoming projects:', error);
        res.status(500).send('Internal Server Error');
    }
};

const showProjectDetailsPage = async (req, res) => {
    try {
        const projectId = req.params.id;
        const project = await getProjectDetails(projectId);

        if (!project) {
            return res.status(404).render('errors/404', { title: 'Not Found', pageTitle: 'Project Not Found' });
        }

        const categories = await getCategoriesByProjectId(projectId);
        let isVolunteering = false;

        if (req.session && req.session.user) {
            isVolunteering = await isUserVolunteering(req.session.user.user_id, projectId);
        }

        res.render('project', {
            pageTitle: project.title,
            project,
            categories,
            isVolunteering
        });
    } catch (error) {
        console.error('Error fetching project details:', error);
        res.status(500).send('Internal Server Error');
    }
};

const processVolunteerSignup = async (req, res) => {
    const projectId = req.params.id;
    const userId = req.session.user.user_id;

    try {
        const project = await getProjectDetails(projectId);
        if (!project) {
            return res.status(404).render('errors/404', { title: 'Not Found', pageTitle: 'Project Not Found' });
        }

        await addVolunteer(userId, projectId);
        req.flash('success', `You are now volunteering for "${project.title}".`);
        res.redirect(`/project/${projectId}`);
    } catch (error) {
        console.error('Error signing up as volunteer:', error);
        req.flash('error', 'Unable to sign up as a volunteer right now.');
        res.redirect(`/project/${projectId}`);
    }
};

const processRemoveVolunteer = async (req, res) => {
    const projectId = req.params.id;
    const userId = req.session.user.user_id;
    const redirectTarget = req.body.redirectTo === 'dashboard' ? '/dashboard' : `/project/${projectId}`;

    try {
        await removeVolunteer(userId, projectId);
        req.flash('success', 'You have been removed as a volunteer from this project.');
        res.redirect(redirectTarget);
    } catch (error) {
        console.error('Error removing volunteer:', error);
        req.flash('error', 'Unable to remove volunteer status right now.');
        res.redirect(redirectTarget);
    }
};

const showNewProjectForm = async (req, res) => {
    try {
        const organizations = await getAllOrganizations();
        const pageTitle = 'Add New Service Project';

        res.render('new-project', { title: pageTitle, pageTitle, organizations });
    } catch (error) {
        console.error('Error loading new project form:', error);
        res.status(500).send('Internal Server Error');
    }
};

const processNewProjectForm = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        errors.array().forEach((error) => {
            req.flash('error', error.msg);
        });

        return res.redirect('/new-project');
    }

    const { title, description, location, date, organizationId } = req.body;

    try {
        await createProject(title, description, location, date, organizationId);

        req.flash('success', 'New service project created successfully!');
        res.redirect('/projects');
    } catch (error) {
        console.error('Error creating new project:', error);
        req.flash('error', 'There was an error creating the service project.');
        res.redirect('/new-project');
    }
};

const showEditProjectForm = async (req, res) => {
    try {
        const projectId = req.params.id;
        const project = await getProjectDetails(projectId);

        if (!project) {
            return res.status(404).render('errors/404', { title: 'Not Found', pageTitle: 'Project Not Found' });
        }

        const organizations = await getAllOrganizations();
        const pageTitle = `Edit Project: ${project.title}`;

        res.render('edit-project', {
            title: pageTitle,
            pageTitle,
            project,
            organizations
        });
    } catch (error) {
        console.error('Error loading edit project form:', error);
        res.status(500).send('Internal Server Error');
    }
};

const processEditProjectForm = async (req, res) => {
    const projectId = req.params.id;
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        errors.array().forEach((error) => {
            req.flash('error', error.msg);
        });

        return res.redirect(`/edit-project/${projectId}`);
    }

    const { title, description, location, date, organizationId } = req.body;

    try {
        await updateProject(projectId, title, description, location, date, organizationId);

        req.flash('success', 'Service project updated successfully!');
        res.redirect(`/project/${projectId}`);
    } catch (error) {
        console.error('Error updating project:', error);
        req.flash('error', 'There was an error updating the service project.');
        res.redirect(`/edit-project/${projectId}`);
    }
};

export {
    showProjectsPage,
    showProjectDetailsPage,
    processVolunteerSignup,
    processRemoveVolunteer,
    showNewProjectForm,
    processNewProjectForm,
    showEditProjectForm,
    processEditProjectForm,
    projectValidation
};