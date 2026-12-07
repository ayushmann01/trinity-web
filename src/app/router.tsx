import { createBrowserRouter, Navigate } from 'react-router-dom'
import { AppLayout } from '@/app/ui/AppLayout'
import { GuestRoute } from '@/app/GuestRoute'
import { ProtectedRoute } from '@/app/ProtectedRoute'
import { LoginPage } from '@/features/auth/pages/LoginPage'
import { SignupPage } from '@/features/auth/pages/SignupPage'
import { ForgotPasswordPage } from '@/features/auth/pages/ForgotPasswordPage'
import { ResetPasswordPage } from '@/features/auth/pages/ResetPasswordPage'
import { ProjectsListPage } from '@/features/projects/pages/ProjectsListPage'
import { ProjectFormPage } from '@/features/projects/pages/ProjectFormPage'
import { ProjectDetailPage } from '@/features/projects/pages/ProjectDetailPage'
import { NewProjectPage } from '@/features/projects/pages/NewProjectPage'
import { EligibilityPlaceholderPage } from '@/features/projects/pages/EligibilityPlaceholderPage'
import { ScorecardPage } from '@/features/scorecard/pages/ScorecardPage'
import { ReviewPreviewPage } from '@/features/review/pages/ReviewPreviewPage'
import { GemCalculatorPage } from '@/features/gem-calculator/pages/GemCalculatorPage'
import { ScorecardPreviewPage } from '@/features/scorecard/pages/ScorecardPreviewPage'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to="/app/projects" replace />,
  },
  {
    path: '/auth',
    element: <GuestRoute />,
    children: [
      { path: 'login', element: <LoginPage /> },
      { path: 'signup', element: <SignupPage /> },
      { path: 'forgot', element: <ForgotPasswordPage /> },
    ],
  },
  { path: '/auth/reset', element: <ResetPasswordPage /> },
  {
    path: '/projects/new',
    element: <ProtectedRoute />,
    children: [
      { index: true, element: <NewProjectPage /> },
      { path: 'eligibility', element: <EligibilityPlaceholderPage /> },
    ],
  },
  // Dev-only preview routes (no auth). Safe to keep; hidden from navigation.
  { path: '/preview/review', element: <ReviewPreviewPage /> },
  { path: '/preview/gem-calculator', element: <GemCalculatorPage /> },
  { path: '/preview/scorecard', element: <ScorecardPreviewPage /> },
  {
    path: '/app',
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: 'projects', element: <ProjectsListPage /> },
          { path: 'projects/new', element: <Navigate to="/projects/new" replace /> },
          { path: 'projects/:projectId', element: <ProjectDetailPage /> },
          { path: 'projects/:projectId/edit', element: <ProjectFormPage /> },
          { path: 'projects/:projectId/scorecard', element: <ScorecardPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])
