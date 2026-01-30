/**
 * Example usage of the centralized error handler
 * 
 * This file demonstrates how to use handleSupabaseError in various scenarios
 * throughout the application.
 */

import { handleSupabaseError, getCurrentUserId } from './errorHandler';
import { supabase } from '../lib/supabase';

/**
 * Example 1: Handling database query errors
 */
export async function exampleDatabaseQuery() {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', 'some-user-id')
      .single();

    if (error) {
      // Use the centralized error handler
      const userError = handleSupabaseError(error, {
        userId: await getCurrentUserId(),
        operation: 'fetch_user',
        resource: 'users',
      });

      // Display user-friendly error message
      console.error(userError.message);
      
      // Handle redirect if needed
      if (userError.redirect) {
        // Navigate to the redirect URL
        window.location.href = userError.redirect;
      }

      return null;
    }

    return data;
  } catch (error) {
    // Handle unexpected errors
    const userError = handleSupabaseError(error as Error);
    console.error(userError.message);
    return null;
  }
}

/**
 * Example 2: Handling authentication errors
 */
export async function exampleSignIn(email: string, password: string) {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      // Handle auth errors with context
      const userError = handleSupabaseError(error, {
        operation: 'sign_in',
        resource: 'auth',
      });

      // Return error to display in UI
      return { success: false, error: userError.message };
    }

    return { success: true, user: data.user };
  } catch (error) {
    const userError = handleSupabaseError(error as Error);
    return { success: false, error: userError.message };
  }
}

/**
 * Example 3: Handling storage errors
 */
export async function exampleFileUpload(file: File, userId: string) {
  try {
    const storagePath = `${userId}/${crypto.randomUUID()}/${file.name}`;

    const { error } = await supabase.storage
      .from('user-files')
      .upload(storagePath, file);

    if (error) {
      // Handle storage errors with detailed context
      const userError = handleSupabaseError(error, {
        userId,
        operation: 'file_upload',
        resource: 'storage',
        fileName: file.name,
        fileSize: file.size,
      });

      // Return user-friendly error
      return { success: false, error: userError.message };
    }

    return { success: true, path: storagePath };
  } catch (error) {
    const userError = handleSupabaseError(error as Error, {
      userId,
      operation: 'file_upload',
    });
    return { success: false, error: userError.message };
  }
}

/**
 * Example 4: Using in React components with error state
 */
export function exampleReactComponent() {
  // In a React component:
  /*
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleFetchData = async () => {
    setLoading(true);
    setError(null);

    try {
      const { data, error: queryError } = await supabase
        .from('files')
        .select('*');

      if (queryError) {
        const userError = handleSupabaseError(queryError, {
          userId: user?.id,
          operation: 'fetch_files',
          resource: 'files',
        });

        setError(userError.message);
        
        if (userError.redirect) {
          navigate(userError.redirect);
        }
        
        return;
      }

      // Process data...
    } catch (err) {
      const userError = handleSupabaseError(err as Error);
      setError(userError.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {error && <div className="error">{error}</div>}
      {loading && <div>Loading...</div>}
      // ... rest of component
    </div>
  );
  */
}

/**
 * Example 5: Using in service layer functions
 */
export async function exampleServiceFunction(userId: string) {
  try {
    const { data, error } = await supabase
      .from('files')
      .select('*')
      .eq('owner_id', userId);

    if (error) {
      // Let the error handler log to security_logs
      const userError = handleSupabaseError(error, {
        userId,
        operation: 'list_files',
        resource: 'files',
      });

      // Throw with user-friendly message
      throw new Error(userError.message);
    }

    return data;
  } catch (error) {
    // Re-throw with handled error
    if (error instanceof Error) {
      throw error;
    }
    
    const userError = handleSupabaseError(error as Error, {
      userId,
      operation: 'list_files',
    });
    throw new Error(userError.message);
  }
}

/**
 * Example 6: Handling errors in async operations with toast notifications
 */
export async function exampleWithToast(userId: string) {
  // In a React component with toast notifications:
  /*
  import { toast } from 'sonner';

  const handleDelete = async (fileId: string) => {
    try {
      const { error } = await supabase
        .from('files')
        .delete()
        .eq('id', fileId);

      if (error) {
        const userError = handleSupabaseError(error, {
          userId,
          operation: 'delete_file',
          resource: 'files',
          fileId,
        });

        toast.error(userError.message);
        return;
      }

      toast.success('File deleted successfully');
    } catch (err) {
      const userError = handleSupabaseError(err as Error, {
        userId,
        operation: 'delete_file',
      });
      toast.error(userError.message);
    }
  };
  */
}

/**
 * Example 7: Handling errors in mutation hooks
 */
export function exampleMutationHook() {
  // In a React Query mutation:
  /*
  import { useMutation } from '@tanstack/react-query';

  const updateUserMutation = useMutation({
    mutationFn: async (updates: UserUpdate) => {
      const { data, error } = await supabase
        .from('users')
        .update(updates)
        .eq('id', userId)
        .select()
        .single();

      if (error) {
        const userError = handleSupabaseError(error, {
          userId,
          operation: 'update_user',
          resource: 'users',
        });
        throw new Error(userError.message);
      }

      return data;
    },
    onError: (error: Error) => {
      // Error is already user-friendly from handleSupabaseError
      toast.error(error.message);
    },
    onSuccess: () => {
      toast.success('User updated successfully');
    },
  });
  */
}
