import { Suspense, lazy } from "react";
import App from "./App";
import OfflineNote from "./components/OfflineNote";
import ScrollThread from "./components/ScrollThread";

// The dashboard's code is fetched only at /control, so a visitor to the site never
// downloads it.
const Control = lazy(() => import("./control/ControlApp"));
// The same for the page of an address the site does not have.
const NotFound = lazy(() => import("./notfound/NotFoundPage"));

/** The site, at /control the dashboard, and anywhere else the "page not found" page. All scroll on the same thread. */
export default function Root({ control, missing }: { control: boolean; missing: boolean }) {
  return (
    <>
      {control ? (
        <Suspense fallback={null}>
          <Control />
        </Suspense>
      ) : missing ? (
        <Suspense fallback={null}>
          <NotFound />
        </Suspense>
      ) : (
        <>
          <App />
          <OfflineNote />
        </>
      )}
      <ScrollThread />
    </>
  );
}
