'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

interface User {
  id: string;
  username: string;
}

export default function CreateTripPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: '',
    description: '',
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Search users
  useEffect(() => {
    async function searchUsers() {
      if (searchQuery.length < 2) {
        setAllUsers([]);
        return;
      }

      try {
        const response = await fetch(`/api/users?search=${encodeURIComponent(searchQuery)}`);
        const data = await response.json();

        if (data.success) {
          setAllUsers(data.data.users);
        }
      } catch (err) {
        console.error('Search error:', err);
      }
    }

    const debounce = setTimeout(searchUsers, 300);
    return () => clearTimeout(debounce);
  }, [searchQuery]);

  const toggleUser = (userId: string) => {
    setSelectedUsers((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (selectedUsers.length === 0) {
      setError('Please select at least one member');
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch('/api/trips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          memberIds: selectedUsers,
        }),
      });

      const data = await response.json();

      if (data.success) {
        router.push(`/trips/${data.data.trip._id}`);
      } else {
        setError(data.error || 'Failed to create trip');
      }
    } catch (err) {
      setError('An error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const selectedUserObjects = allUsers.filter((u) => selectedUsers.includes(u.id));

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Create New Trip</h1>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-md">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          <Input
            label="Trip Name"
            type="text"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
            placeholder="e.g., Tokyo Trip 2026"
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description (optional)
            </label>
            <textarea
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="What's this trip about?"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Add Members
            </label>
            <Input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search users by username..."
            />

            {searchQuery.length >= 2 && allUsers.length > 0 && (
              <div className="mt-2 border border-gray-300 rounded-md max-h-60 overflow-y-auto">
                {allUsers.map((user) => (
                  <div
                    key={user.id}
                    className="px-3 py-2 hover:bg-gray-50 cursor-pointer flex items-center"
                    onClick={() => toggleUser(user.id)}
                  >
                    <input
                      type="checkbox"
                      checked={selectedUsers.includes(user.id)}
                      onChange={() => {}}
                      className="mr-3"
                    />
                    <span className="text-gray-900">{user.username}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {selectedUserObjects.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Selected Members ({selectedUserObjects.length})
              </label>
              <div className="flex flex-wrap gap-2">
                {selectedUserObjects.map((user) => (
                  <span
                    key={user.id}
                    className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-blue-100 text-blue-800"
                  >
                    {user.username}
                    <button
                      type="button"
                      onClick={() => toggleUser(user.id)}
                      className="ml-2 text-blue-600 hover:text-blue-800"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-3">
            <Button type="submit" fullWidth isLoading={isLoading}>
              Create Trip
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => router.back()}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
