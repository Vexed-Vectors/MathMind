import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import StackView from './pages/StackView';
import ChatView from './pages/ChatView';
import TextToLatex from './pages/TextToLatex';
import NotebookLMImport from './pages/NotebookLMImport';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="stacks/:id" element={<StackView />} />
          <Route path="chats/:id" element={<ChatView />} />
          <Route path="tools/latex" element={<TextToLatex />} />
          <Route path="tools/import" element={<NotebookLMImport />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
