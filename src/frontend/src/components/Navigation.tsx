import React from 'react';
import { Home, Upload, User, LogIn, LogOut, Loader2, MessageCircle, Users as UsersIcon } from 'lucide-react';
import { Link, useLocation } from '@tanstack/react-router';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { useInternetIdentity } from '../hooks/useInternetIdentity';
import { useGetUnreadMessageCount } from '../hooks/useQueries';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

export function Navigation() {
  const location = useLocation();
  const { login, clear, loginStatus, identity } = useInternetIdentity();
  const queryClient = useQueryClient();
  const { data: unreadCount } = useGetUnreadMessageCount();

  const isAuthenticated = !!identity;
  const currentPath = location.pathname;

  const navItems = [
    { to: '/', label: 'Home', icon: Home, requiresAuth: false },
    { to: '/users', label: 'Users', icon: UsersIcon, requiresAuth: false },
    { to: '/messages', label: 'Messages', icon: MessageCircle, requiresAuth: true, badge: Number(unreadCount || 0n) },
    { to: '/upload', label: 'Upload', icon: Upload, requiresAuth: true },
    { to: '/profile', label: 'Profile', icon: User, requiresAuth: true },
  ];

  const handleAuth = async () => {
    if (isAuthenticated) {
      await clear();
      queryClient.clear();
      toast.success('Logged out successfully');
    } else {
      try {
        await login();
        toast.success('Logged in successfully');
      } catch (error: any) {
        console.error('Login error:', error);
        if (error.message === 'User is already authenticated') {
          await clear();
          setTimeout(() => login(), 300);
        } else {
          toast.error('Failed to login');
        }
      }
    }
  };

  const authButtonText =
    loginStatus === 'logging-in' ? 'Logging in...' : isAuthenticated ? 'Logout' : 'Login';

  return (
    <nav className="bg-card/95 border-b border-border sticky top-0 z-50 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
              <span className="text-white font-bold text-lg">V</span>
            </div>
            <span className="text-2xl font-display tracking-wide hidden sm:block">
              VideoGram
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-2">
            {navItems.map((item) => {
              if (item.requiresAuth && !isAuthenticated) return null;
              
              const isActive = currentPath === item.to;
              const Icon = item.icon;

              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors relative ${
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'text-foreground hover:bg-secondary'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="font-medium">{item.label}</span>
                  {item.badge && item.badge > 0 && (
                    <Badge variant="destructive" className="ml-1 h-5 min-w-5 px-1">
                      {item.badge > 99 ? '99+' : item.badge}
                    </Badge>
                  )}
                </Link>
              );
            })}
          </div>

          <Button
            onClick={handleAuth}
            disabled={loginStatus === 'logging-in'}
            variant={isAuthenticated ? 'outline' : 'default'}
            className="gap-2"
          >
            {loginStatus === 'logging-in' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : isAuthenticated ? (
              <LogOut className="h-4 w-4" />
            ) : (
              <LogIn className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">{authButtonText}</span>
          </Button>
        </div>
      </div>

      <div className="md:hidden border-t border-border">
        <div className="flex items-center justify-around px-4 py-2">
          {navItems.map((item) => {
            if (item.requiresAuth && !isAuthenticated) return null;
            
            const isActive = currentPath === item.to;
            const Icon = item.icon;

            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex flex-col items-center gap-1 py-2 px-4 rounded-lg transition-colors relative ${
                  isActive
                    ? 'text-primary'
                    : 'text-muted-foreground'
                }`}
              >
                <div className="relative">
                  <Icon className="h-5 w-5" />
                  {item.badge && item.badge > 0 && (
                    <Badge 
                      variant="destructive" 
                      className="absolute -top-2 -right-2 h-4 min-w-4 px-1 text-xs"
                    >
                      {item.badge > 9 ? '9+' : item.badge}
                    </Badge>
                  )}
                </div>
                <span className="text-xs font-medium">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
