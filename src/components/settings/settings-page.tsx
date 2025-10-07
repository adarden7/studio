
'use client';

import React from 'react';
import { useLocalStorage } from '@/hooks/use-local-storage';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { SidebarTrigger } from '../ui/sidebar';
import { MultiSelect } from '../ui/multi-select';
import { Trash2, PlusCircle } from 'lucide-react';
import { format } from 'date-fns';

type ChurchInfo = {
  name: string;
  website: string;
  address: string;
  city: string;
  phone: string;
  socials: {
    twitter: string;
    facebook: string;
  };
};

const INITIAL_CHURCH_STATE: ChurchInfo = {
  name: '',
  website: '',
  address: '',
  city: '',
  phone: '',
  socials: {
    twitter: '',
    facebook: '',
  },
};

type User = {
    id: string;
    name: string;
    teams: string[];
    roles: string[];
    createdAt: string;
};

const AVAILABLE_TEAMS = [
    { value: 'praise_team_1', label: 'Praise Team 1' },
    { value: 'praise_team_2', label: 'Praise Team 2' },
    { value: 'youth_band', label: 'Youth Band' },
    { value: 'choir', label: 'Choir' },
];

const AVAILABLE_ROLES = [
    { value: 'praise_leader', label: 'Praise Leader' },
    { value: 'praise_director', label: 'Praise Director' },
    { value: 'vocalist', label: 'Vocalist' },
    { value: 'musician', label: 'Musician' },
    { value: 'audio_tech', label: 'Audio Tech' },
    { value: 'visuals_tech', label: 'Visuals Tech' },
];


export function SettingsPage() {
  const [churchInfo, setChurchInfo] = useLocalStorage<ChurchInfo>('church-info', INITIAL_CHURCH_STATE);
  const [users, setUsers] = useLocalStorage<User[]>('fmw-users', []);
  const [newUserName, setNewUserName] = React.useState('');
  const { toast } = useToast();

  const handleChurchChange = (field: keyof ChurchInfo, value: string) => {
    setChurchInfo(prev => ({ ...prev, [field]: value }));
  };

  const handleSocialChange = (platform: 'twitter' | 'facebook', value: string) => {
    setChurchInfo(prev => ({
      ...prev,
      socials: { ...prev.socials, [platform]: value },
    }));
  };
  
  const handleAddUser = () => {
    if (newUserName.trim() === '') {
        toast({
            variant: 'destructive',
            title: 'Invalid Name',
            description: 'User name cannot be empty.',
        });
        return;
    }
    const newUser: User = {
        id: crypto.randomUUID(),
        name: newUserName.trim(),
        teams: [],
        roles: [],
        createdAt: new Date().toISOString(),
    };
    setUsers(prev => [...prev, newUser]);
    setNewUserName('');
    toast({
        title: 'User Added',
        description: `${newUser.name} has been added.`,
    });
  };

  const handleDeleteUser = (userId: string) => {
    setUsers(prev => prev.filter(user => user.id !== userId));
    toast({
        title: 'User Removed',
        description: 'The user has been removed successfully.',
    });
  };

  const handleUserUpdate = (userId: string, field: 'teams' | 'roles', value: string[]) => {
    setUsers(prev => prev.map(user => 
        user.id === userId ? { ...user, [field]: value } : user
    ));
  };


  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // The useLocalStorage hook already saves on change, but we can show a toast here.
    toast({
      title: "Settings Saved",
      description: "Your information has been updated.",
    });
  };

  return (
    <div className="space-y-8 animate-in fade-in-50 duration-500">
        <div className="flex items-center gap-4">
            <SidebarTrigger />
            <h2 className="text-3xl font-bold tracking-tight">Settings</h2>
        </div>
        <Card>
            <CardHeader>
                <CardTitle>Church Information</CardTitle>
                <CardDescription>Manage your church's public information. This data may be used in future analysis and reports.</CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <Label htmlFor="church-name">Church Name</Label>
                            <Input id="church-name" value={churchInfo.name} onChange={e => handleChurchChange('name', e.target.value)} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="church-website">Website</Label>
                            <Input id="church-website" type="url" value={churchInfo.website} onChange={e => handleChurchChange('website', e.target.value)} />
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="church-address">Address</Label>
                            <Input id="church-address" value={churchInfo.address} onChange={e => handleChurchChange('address', e.target.value)} />
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="church-city">City</Label>
                            <Input id="church-city" value={churchInfo.city} onChange={e => handleChurchChange('city', e.target.value)} />
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="church-phone">Phone Number</Label>
                            <Input id="church-phone" type="tel" value={churchInfo.phone} onChange={e => handleChurchChange('phone', e.target.value)} />
                        </div>
                    </div>

                    <div className="space-y-4 pt-4">
                        <h3 className="text-lg font-medium">Social Media</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <Label htmlFor="social-twitter">Twitter / X URL</Label>
                                <Input id="social-twitter" type="url" value={churchInfo.socials.twitter} onChange={e => handleSocialChange('twitter', e.target.value)} placeholder="https://x.com/yourchurch" />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="social-facebook">Facebook URL</Label>
                                <Input id="social-facebook" type="url" value={churchInfo.socials.facebook} onChange={e => handleSocialChange('facebook', e.target.value)} placeholder="https://facebook.com/yourchurch" />
                            </div>
                        </div>
                    </div>
                </form>
            </CardContent>
        </Card>
        
        <Card>
            <CardHeader>
                <CardTitle>User & Team Management</CardTitle>
                <CardDescription>Add and assign users to teams and roles. This will be used to assign leaders to service segments.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="flex items-center gap-2 border-b pb-6">
                    <Input 
                        placeholder="Enter new user name"
                        value={newUserName}
                        onChange={e => setNewUserName(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleAddUser()}
                    />
                    <Button onClick={handleAddUser}><PlusCircle className="mr-2 h-4 w-4" />Add User</Button>
                </div>
                
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">User List</h3>
                  {users.length > 0 ? (
                    <div className="space-y-4">
                      {users.map(user => (
                          <div key={user.id} className="grid grid-cols-[1fr_auto] items-start gap-4 rounded-lg border p-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-[1fr_1.5fr_1.5fr] gap-4 items-start">
                                <div>
                                    <Label className="text-xs text-muted-foreground">User Name</Label>
                                    <p className="font-semibold">{user.name}</p>
                                    {user.createdAt && (
                                        <p className="text-xs text-muted-foreground">
                                            Added: {format(new Date(user.createdAt), "MMM d, yyyy")}
                                        </p>
                                    )}
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor={`teams-${user.id}`} className="text-xs text-muted-foreground">Teams</Label>
                                    <MultiSelect 
                                        id={`teams-${user.id}`}
                                        options={AVAILABLE_TEAMS}
                                        selected={user.teams}
                                        onChange={selected => handleUserUpdate(user.id, 'teams', selected)}
                                        placeholder="Select teams..."
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor={`roles-${user.id}`} className="text-xs text-muted-foreground">Roles</Label>
                                    <MultiSelect
                                        id={`roles-${user.id}`}
                                        options={AVAILABLE_ROLES}
                                        selected={user.roles}
                                        onChange={selected => handleUserUpdate(user.id, 'roles', selected)}
                                        placeholder="Select roles..."
                                    />
                                </div>
                            </div>
                              <div className="flex items-center h-full">
                                  <Button variant="ghost" size="icon" onClick={() => handleDeleteUser(user.id)}>
                                      <Trash2 className="h-4 w-4 text-destructive" />
                                      <span className="sr-only">Delete user</span>
                                  </Button>
                              </div>
                          </div>
                      ))}
                    </div>
                  ) : (
                      <p className="text-center text-sm text-muted-foreground">No users added yet. Add a user above to get started.</p>
                  )}
                </div>
                
                 <div className="flex justify-end pt-4">
                    <Button onClick={handleSubmit}>Save All Settings</Button>
                </div>
            </CardContent>
        </Card>
    </div>
  );
}
