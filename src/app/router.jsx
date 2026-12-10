import { createBrowserRouter, Navigate } from "react-router-dom";
import Layout from "./Layout";
import SearchPage from "../modules/search/pages/SearchPage/SearchPage";
import ResultsPage from "../modules/search/pages/ResultsPage/ResultsPage";
import CvPage from "../modules/cv/pages/CvPage/CvPage";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <Layout />,
    children: [
      { index: true, element: <Navigate to="/search" replace /> },
      { path: "search", element: <SearchPage /> },
      { path: "search/results", element: <ResultsPage /> },
      { path: "cv", element: <CvPage /> },
      { path: "*", element: <Navigate to="/search" replace /> },
    ],
  },
]);
