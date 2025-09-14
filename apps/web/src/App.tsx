import { Routes, Route } from 'react-router-dom';
import { Box } from '@chakra-ui/react';
import SearchPage from './pages/SearchPage';
import ResultsPage from './pages/ResultsPage';
import DetailPage from './pages/DetailPage';

function App() {
  return (
    <Box minH="100vh" bg="gray.50">
      <Routes>
        <Route path="/" element={<SearchPage />} />
        <Route path="/results" element={<ResultsPage />} />
        <Route path="/doc/:id" element={<DetailPage />} />
      </Routes>
    </Box>
  );
}

export default App;