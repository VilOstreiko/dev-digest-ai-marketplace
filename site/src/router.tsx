import { createBrowserRouter } from 'react-router';
import { Layout } from './components/Layout';
import { LoadError } from './components/States';
import { Home } from './pages/Home';
import { NotFound } from './pages/NotFound';
import { Search } from './pages/Search';

export const router = createBrowserRouter(
  [
    {
      element: <Layout />,
      children: [
        {
          errorElement: <LoadError what="this page" onRetry={() => location.reload()} />,
          children: [
            { index: true, element: <Home /> },
            { path: 'search', element: <Search /> },
            { path: '*', element: <NotFound /> },
          ],
        },
      ],
    },
  ],
  { basename: import.meta.env.BASE_URL },
);
