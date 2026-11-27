import { useEffect, useState, type ReactNode } from 'react';
import { RouterProvider } from 'react-router';
import { router } from './routes';
import { AuthProvider } from './lib/auth';
import { ContentProvider, useContent } from './lib/content';
import { ProjectsProvider, useProjects } from './lib/projects';
import { NavProvider, useNav } from './lib/nav';
import { ExperienceProvider, useExperience } from './lib/experience';
import { SocialLinksProvider } from './lib/social-links';
import { AdminsProvider } from './lib/admins';
import { EditorProvider } from './components/admin/editor';

/**
 * Waits for the saved content so visitors never see placeholder text flash
 * before the real one. Gives up after a few seconds on a bad connection.
 */
function WhenLoaded({ children }: { children: ReactNode }) {
  const content = useContent();
  const projects = useProjects();
  const nav = useNav();
  const experience = useExperience();
  const ready = content.ready && projects.ready && nav.ready && experience.ready;
  const [timedOut, setTimedOut] = useState(false);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setTimedOut(true), 5000);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (ready || timedOut) setShown(true);
  }, [ready, timedOut]);

  if (!shown) {
    return (
      <div className="flex min-h-screen items-center justify-center" role="status">
        <span className="sr-only">불러오는 중</span>
        <span className="h-8 w-8 animate-spin rounded-full border-2 border-[#E5E5E5] border-t-[#5bc0cc]" />
      </div>
    );
  }
  return <>{children}</>;
}

export default function App() {
  return (
    <AuthProvider>
      <AdminsProvider>
        <ContentProvider>
          <ProjectsProvider>
            <NavProvider>
              <ExperienceProvider>
                <SocialLinksProvider>
                  <EditorProvider>
                    <WhenLoaded>
                      <RouterProvider router={router} />
                    </WhenLoaded>
                  </EditorProvider>
                </SocialLinksProvider>
              </ExperienceProvider>
            </NavProvider>
          </ProjectsProvider>
        </ContentProvider>
      </AdminsProvider>
    </AuthProvider>
  );
}
