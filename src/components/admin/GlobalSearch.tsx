import { useState, useMemo, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  File,
  User,
  MessageSquare,
  X,
} from 'lucide-react';

interface SearchResult {
  id: string;
  type: 'file' | 'user' | 'chat';
  title: string;
  subtitle: string;
  path: string;
}

interface GlobalSearchProps {
  isOpen: boolean;
  onClose: () => void;
}

const typeIcons = {
  file: File,
  user: User,
  chat: MessageSquare,
};

const typeColors = {
  file: 'text-[#FF2D92]',
  user: 'text-blue-500',
  chat: 'text-purple-500',
};

export default function GlobalSearch({ isOpen, onClose }: GlobalSearchProps) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const navigate = useNavigate();

  const results = useMemo(() => {
    if (!query.trim()) {
      return [];
    }

    const searchResults: SearchResult[] = [];
    const lowerQuery = query.toLowerCase();

    // Search files
    mockFiles.forEach((file) => {
      if (file.name.toLowerCase().includes(lowerQuery)) {
        searchResults.push({
          id: file.id,
          type: 'file',
          title: file.name,
          subtitle: `${file.status} • ${(file.size / 1024 / 1024).toFixed(2)}MB`,
          path: '/admin/files',
        });
      }
    });

    // Search users
    mockUsers.forEach((user) => {
      if (
        user.name.toLowerCase().includes(lowerQuery) ||
        user.email.toLowerCase().includes(lowerQuery)
      ) {
        searchResults.push({
          id: user.id,
          type: 'user',
          title: user.name,
          subtitle: `${user.email} • ${user.role}`,
          path: '/admin/users',
        });
      }
    });

    // Search conversations
    mockConversations.forEach((conv) => {
      const participant = conv.participants.find((p) =>
        p.name.toLowerCase().includes(lowerQuery)
      );
      if (participant) {
        searchResults.push({
          id: conv.id,
          type: 'chat',
          title: participant.name,
          subtitle: `${conv.type} chat • ${conv.status}`,
          path: '/admin/chat',
        });
      }
    });

    return searchResults.slice(0, 10);
  }, [query]);

  const handleQueryChange = useCallback((newQuery: string) => {
    setQuery(newQuery);
    setSelectedIndex(0);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setSelectedIndex((prev) => Math.min(prev + 1, results.length - 1));
          break;
        case 'ArrowUp':
          e.preventDefault();
          setSelectedIndex((prev) => Math.max(prev - 1, 0));
          break;
        case 'Enter':
          e.preventDefault();
          if (results[selectedIndex]) {
            navigate(results[selectedIndex].path);
            onClose();
          }
          break;
        case 'Escape':
          onClose();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, results, selectedIndex, navigate, onClose]);

  const handleResultClick = (result: SearchResult) => {
    navigate(result.path);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh] bg-black/50 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -20 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl bg-[#0d0d12] border border-[#FF2D92]/30 rounded-lg shadow-lg overflow-hidden"
          >
            {/* Search Input */}
            <div className="flex items-center gap-3 p-4 border-b border-[#FF2D92]/10">
              <Search className="w-5 h-5 text-[#8b8b9e]" />
              <input
                type="text"
                placeholder="Search files, users, chats..."
                value={query}
                onChange={(e) => handleQueryChange(e.target.value)}
                autoFocus
                className="flex-1 bg-transparent text-[#f0f0f5] placeholder-[#8b8b9e] focus:outline-none"
              />
              <button
                onClick={onClose}
                className="p-1 text-[#8b8b9e] hover:text-[#f0f0f5] hover:bg-[#1a1a24] rounded transition-default"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Results */}
            <div className="max-h-80 overflow-y-auto">
              {results.length === 0 && query && (
                <div className="p-8 text-center text-[#8b8b9e]">
                  <p>No results found for "{query}"</p>
                </div>
              )}
              {results.length === 0 && !query && (
                <div className="p-8 text-center text-[#8b8b9e]">
                  <p>Start typing to search...</p>
                </div>
              )}
              {results.map((result, index) => {
                const Icon = typeIcons[result.type];
                return (
                  <button
                    key={`${result.type}-${result.id}`}
                    onClick={() => handleResultClick(result)}
                    className={`w-full flex items-center gap-3 px-4 py-3 transition-default ${
                      index === selectedIndex
                        ? 'bg-[#FF2D92]/10'
                        : 'hover:bg-[#1a1a24]'
                    }`}
                  >
                    <div className={`w-8 h-8 flex items-center justify-center bg-[#1a1a24] rounded ${typeColors[result.type]}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 text-left">
                      <p className="text-sm font-medium text-[#f0f0f5]">{result.title}</p>
                      <p className="text-xs text-[#8b8b9e]">{result.subtitle}</p>
                    </div>
                    <span className={`px-2 py-0.5 text-[10px] font-medium uppercase rounded ${
                      result.type === 'file' ? 'bg-[#FF2D92]/10 text-[#FF2D92]' :
                      result.type === 'user' ? 'bg-blue-500/10 text-blue-500' :
                      'bg-purple-500/10 text-purple-500'
                    }`}>
                      {result.type}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between px-4 py-3 border-t border-[#FF2D92]/10 text-xs text-[#8b8b9e]">
              <div className="flex items-center gap-4">
                <span>↑↓ Navigate</span>
                <span>↵ Select</span>
                <span>ESC Close</span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
