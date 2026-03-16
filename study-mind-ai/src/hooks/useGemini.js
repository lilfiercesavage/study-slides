import { useState, useCallback } from 'react';

export const useGemini = (apiFunction) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const execute = useCallback(async (...args) => {
    setLoading(true);
    setError(null);
    setData(null);
    
    try {
      const result = await apiFunction(...args);
      setData(result);
      return result; // Also return it so the caller can use it immediately
    } catch (err) {
      setError(err.message || "An unexpected error occurred");
      throw err;
    } finally {
      setLoading(false);
    }
  }, [apiFunction]);

  return { execute, data, setData, loading, error };
};
