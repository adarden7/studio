
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useLocalStorage } from '@/hooks/use-local-storage';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { SidebarTrigger } from '../ui/sidebar';
import { MultiSelect, type MultiSelectOption } from '../ui/multi-select';
import { Trash2, PlusCircle, Building, Users, Shield, Music, KeyRound, Youtube, Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { format } from 'date-fns';
import type { User, WorshipSetSettings, Role, Team, ApiSettings, AnalyzedVideo } from '@/lib/types';
import { INITIAL_ROLES, INITIAL_TEAMS, INITIAL_WORSHIP_SETTINGS, INITIAL_API_SETTINGS } from '@/lib/initial-data';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '../ui/badge';
import { useDebounce } from '@/hooks/use-debounce';
import { validateApiKey } from '@/app/actions/dashboard.actions';
import Image from 'next/image';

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

const ApiSettingsForm = ({ onFetchVideos }: { onFetchVideos: () => void }) => {
    const [settings, setSettings] = useLocalStorage<ApiSettings>('fmw-api-settings', INITIAL_API_SETTINGS);
    const [analysisData] = useLocalStorage<AnalyzedVideo[] | null>('fmw-analysis-cache', null);
    const [currentChannelId, setCurrentChannelId] = useState('');
    const [apiKeyValidation, setApiKeyValidation] = useState<{isValid: boolean | null, message?: string, checking: boolean}>({ isValid: null, checking: false });
    const { toast } = useToast();

    const debouncedApiKey = useDebounce(settings.youtubeApiKey, 500);

    const checkApiKey = useCallback(async (key: string) => {
        if (!key) {
            setApiKeyValidation({ isValid: null, checking: false });
            return;
        }
        setApiKeyValidation({ isValid: null, checking: true, message: 'Validating...' });
        const result = await validateApiKey(key);
        setApiKeyValidation({ isValid: result.isValid, message: result.message, checking: false });
    }, []);

    useEffect(() => {
        if (debouncedApiKey) {
            checkApiKey(debouncedApiKey);
        } else {
            setApiKeyValidation({ isValid: null, checking: false });
        }
    }, [debouncedApiKey, checkApiKey]);


    const handleAddChannel = () => {
        if (currentChannelId && !settings.channelIds.includes(currentChannelId)) {
            setSettings(prev => ({...prev, channelIds: [...prev.channelIds, currentChannelId]}));
            setCurrentChannelId('');
        }
    };
    
    const handleDeleteChannel = (id: string) => {
        setSettings(prev => ({...prev, channelIds: prev.channelIds.filter(cid => cid !== id)}));
    };
    
    const handleFetchClick = () => {
        if (!settings.youtubeApiKey || settings.channelIds.length === 0) {
            toast({
                variant: 'destructive',
                title: 'Missing Information',
                description: 'Please provide a valid YouTube API Key and at least one Channel ID.',
            });
            return;
        }
        if (apiKeyValidation.isValid === false) {
             toast({
                variant: 'destructive',
                title: 'Invalid API Key',
                description: apiKeyValidation.message || 'Please check your YouTube API key.',
            });
            return;
        }
        onFetchVideos();
    }
    
    const handleClearCache = () => {
        localStorage.removeItem('fmw-analysis-cache');
        localStorage.removeItem('fmw-selectable-videos-cache');
        toast({
            title: 'Cache Cleared',
            description: 'All cached video and analysis data has been removed.',
        });
        // Reload to reflect the cleared cache state
        setTimeout(() => window.location.reload(), 1000);
    }

    return (
    <Card>
      <CardHeader>
        <CardTitle>API & Data Sources</CardTitle>
        <CardDescription>Manage your YouTube API Key and the Channel IDs you want to analyze.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="youtube-api-key">YouTube API Key</Label>
          <div className="flex items-center gap-2">
            <Input 
                id="youtube-api-key" 
                type="password" 
                value={settings.youtubeApiKey} 
                onChange={e => setSettings(prev => ({ ...prev, youtubeApiKey: e.target.value }))}
                placeholder="Enter your YouTube Data API v3 key"
            />
            {apiKeyValidation.checking && <Loader2 className="h-5 w-5 animate-spin" />}
            {apiKeyValidation.isValid === true && <CheckCircle2 className="h-5 w-5 text-green-500" />}
            {apiKeyValidation.isValid === false && <XCircle className="h-5 w-5 text-destructive" />}
          </div>
          {apiKeyValidation.message && <p className={`text-sm ${apiKeyValidation.isValid === false ? 'text-destructive' : 'text-muted-foreground'}`}>{apiKeyValidation.message}</p>}
          <p className="text-xs text-muted-foreground">Your key is stored locally in your browser and is never shared.</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="youtube-channel-id">YouTube Channel IDs</Label>
          <div className="flex items-center gap-2">
            <Input 
                id="youtube-channel-id" 
                value={currentChannelId}
                onChange={e => setCurrentChannelId(e.target.value)}
                placeholder="e.g. UC_x5XG1OV2P6uZZ5FSM9Ttw"
                onKeyDown={e => e.key === 'Enter' && handleAddChannel()}
            />
            <Button onClick={handleAddChannel}><PlusCircle className="mr-2 h-4 w-4" /> Add</Button>
          </div>
          <div className="space-y-2 pt-2">
            {settings.channelIds.map(id => (
                <div key={id} className="flex items-center justify-between p-2 rounded-md border text-sm">
                    <span className="font-mono text-xs">{id}</span>
                    <Button variant="ghost" size="icon" onClick={() => handleDeleteChannel(id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                </div>
            ))}
          </div>
           {settings.channelIds.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No channels added yet.</p>}
        </div>

        <div className="space-y-4">
            <Label>Currently Analyzed Services</Label>
            {analysisData && analysisData.length > 0 ? (
                <div className="rounded-md border max-h-96 overflow-y-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Service</TableHead>
                                <TableHead>Channel</TableHead>
                                <TableHead className="text-right">Date</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {analysisData.map(video => (
                                <TableRow key={video.id}>
                                    <TableCell className="font-medium truncate max-w-xs">{video.title}</TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-2">
                                            <Image src={video.channel.avatarUrl} alt={video.channel.name} width={20} height={20} className="rounded-full" />
                                            <span>{video.channel.name}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right">{format(new Date(video.uploadDate), 'MMM d, yyyy')}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            ) : (
                <div className="text-sm text-muted-foreground text-center py-4 border rounded-md">
                    No services have been analyzed yet.
                </div>
            )}
        </div>


        <div className="flex justify-between">
            <Button variant="outline" onClick={handleClearCache}><Trash2 className="mr-2 h-4 w-4"/>Clear Cache</Button>
            <Button onClick={handleFetchClick}>Fetch Videos</Button>
        </div>
      </CardContent>
    </Card>
    );
};


const ChurchInfoForm = () => {
  const [churchInfo, setChurchInfo] = useLocalStorage<ChurchInfo>('church-info', INITIAL_CHURCH_STATE);
  
  const handleChurchChange = (field: keyof ChurchInfo, value: string) => {
    setChurchInfo(prev => ({ ...prev, [field]: value }));
  };

  const handleSocialChange = (platform: 'twitter' | 'facebook', value: string) => {
    setChurchInfo(prev => ({
      ...prev,
      socials: { ...prev.socials, [platform]: value },
    }));
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Church Information</CardTitle>
        <CardDescription>Manage your church's public information. This data may be used in future analysis and reports.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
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
      </CardContent>
    </Card>
  );
};

const UserManagement = () => {
    const [users, setUsers] = useLocalStorage<User[]>('fmw-users', []);
    const [roles] = useLocalStorage<Role[]>('fmw-roles', INITIAL_ROLES);
    const [teams] = useLocalStorage<Team[]>('fmw-teams', INITIAL_TEAMS);

    const [newUserName, setNewUserName] = useState('');
    const { toast } = useToast();

    const roleOptions: MultiSelectOption[] = roles.map(r => ({ value: r.id, label: r.name }));
    const teamOptions: MultiSelectOption[] = teams.map(t => ({ value: t.id, label: t.name }));

    const handleAddUser = () => {
        if (newUserName.trim() === '') {
            toast({ variant: 'destructive', title: 'Invalid Name', description: 'User name cannot be empty.' });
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
        toast({ title: 'User Added', description: `${newUser.name} has been added.` });
    };

    const handleDeleteUser = (userId: string) => {
        setUsers(prev => prev.filter(user => user.id !== userId));
        toast({ title: 'User Removed', description: 'The user has been removed successfully.' });
    };

    const handleUserUpdate = (userId: string, field: 'teams' | 'roles', value: string[]) => {
        setUsers(prev => prev.map(user => 
            user.id === userId ? { ...user, [field]: value } : user
        ));
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>User Management</CardTitle>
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
                    <div className="rounded-md border">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>User</TableHead>
                            <TableHead>Teams</TableHead>
                            <TableHead>Roles</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {users.map(user => (
                            <TableRow key={user.id}>
                              <TableCell className="font-medium">
                                <div>{user.name}</div>
                                {user.createdAt && (
                                  <div className="text-xs text-muted-foreground">
                                    Added: {format(new Date(user.createdAt), "MMM d, yyyy")}
                                  </div>
                                )}
                              </TableCell>
                              <TableCell className="min-w-[200px]">
                                <MultiSelect 
                                  id={`teams-${user.id}`}
                                  options={teamOptions}
                                  selected={user.teams}
                                  onChange={selected => handleUserUpdate(user.id, 'teams', selected)}
                                  placeholder="Select teams..."
                                />
                              </TableCell>
                              <TableCell className="min-w-[200px]">
                                <MultiSelect
                                  id={`roles-${user.id}`}
                                  options={roleOptions}
                                  selected={user.roles}
                                  onChange={selected => handleUserUpdate(user.id, 'roles', selected)}
                                  placeholder="Select roles..."
                                />
                              </TableCell>
                              <TableCell className="text-right">
                                <Button variant="ghost" size="icon" onClick={() => handleDeleteUser(user.id)}>
                                  <Trash2 className="h-4 w-4 text-destructive" />
                                  <span className="sr-only">Delete user</span>
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  ) : (
                      <p className="text-center text-sm text-muted-foreground py-8">No users added yet. Add a user above to get started.</p>
                  )}
                </div>
            </CardContent>
        </Card>
    )
}

const RolesAndTeamsManagement = () => {
    const [roles, setRoles] = useLocalStorage<Role[]>('fmw-roles', INITIAL_ROLES);
    const [teams, setTeams] = useLocalStorage<Team[]>('fmw-teams', INITIAL_TEAMS);
    const [newItemName, setNewItemName] = useState({ role: '', team: '' });
    const { toast } = useToast();

    const handleAddItem = (type: 'role' | 'team') => {
        const name = newItemName[type].trim();
        if (name === '') {
            toast({ variant: 'destructive', title: 'Invalid Name', description: `${type} name cannot be empty.` });
            return;
        }

        const newItem = { id: name.toLowerCase().replace(/\s+/g, '-'), name };

        if (type === 'role') {
            if (roles.some(r => r.id === newItem.id)) {
                 toast({ variant: 'destructive', title: 'ID already exists', description: `A role with the ID "${newItem.id}" already exists.` });
                 return;
            }
            setRoles(prev => [...prev, newItem]);
            toast({ title: 'Role Added', description: `The role "${name}" has been created.` });
        } else {
            if (teams.some(t => t.id === newItem.id)) {
                 toast({ variant: 'destructive', title: 'ID already exists', description: `A team with the ID "${newItem.id}" already exists.` });
                 return;
            }
            setTeams(prev => [...prev, newItem]);
            toast({ title: 'Team Added', description: `The team "${name}" has been created.` });
        }

        setNewItemName(prev => ({ ...prev, [type]: '' }));
    };

    const handleDeleteItem = (type: 'role' | 'team', id: string) => {
        if (type === 'role') {
            setRoles(prev => prev.filter(r => r.id !== id));
            toast({ title: 'Role Removed' });
        } else {
            setTeams(prev => prev.filter(t => t.id !== id));
            toast({ title: 'Team Removed' });
        }
    };
    
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <Card>
                <CardHeader>
                    <CardTitle>Manage Roles</CardTitle>
                    <CardDescription>Create and delete roles for your organization.</CardDescription>
                </CardHeader>
                <CardContent>
                     <div className="flex items-center gap-2 mb-4">
                        <Input 
                            placeholder="Enter new role name"
                            value={newItemName.role}
                            onChange={e => setNewItemName(p => ({ ...p, role: e.target.value }))}
                            onKeyDown={e => e.key === 'Enter' && handleAddItem('role')}
                        />
                        <Button onClick={() => handleAddItem('role')}><PlusCircle className="mr-2 h-4 w-4" />Add Role</Button>
                    </div>
                    <div className="space-y-2 rounded-md border p-2 h-64 overflow-y-auto">
                        {roles.length > 0 ? roles.map(role => (
                            <div key={role.id} className="flex items-center justify-between p-2 rounded-md hover:bg-muted">
                                <div>
                                    <span className="font-medium">{role.name}</span>
                                    <Badge variant="outline" className="ml-2 font-mono">{role.id}</Badge>
                                </div>
                                <Button variant="ghost" size="icon" onClick={() => handleDeleteItem('role', role.id)}>
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                    <span className="sr-only">Delete {role.name}</span>
                                </Button>
                            </div>
                        )) : <p className="text-center text-sm text-muted-foreground p-4">No roles created yet.</p>}
                    </div>
                </CardContent>
            </Card>
            <Card>
                <CardHeader>
                    <CardTitle>Manage Teams</CardTitle>
                    <CardDescription>Create and delete teams for your organization.</CardDescription>
                </CardHeader>
                <CardContent>
                     <div className="flex items-center gap-2 mb-4">
                        <Input 
                            placeholder="Enter new team name"
                            value={newItemName.team}
                            onChange={e => setNewItemName(p => ({ ...p, team: e.target.value }))}
                            onKeyDown={e => e.key === 'Enter' && handleAddItem('team')}
                        />
                        <Button onClick={() => handleAddItem('team')}><PlusCircle className="mr-2 h-4 w-4" />Add Team</Button>
                    </div>
                     <div className="space-y-2 rounded-md border p-2 h-64 overflow-y-auto">
                        {teams.length > 0 ? teams.map(team => (
                            <div key={team.id} className="flex items-center justify-between p-2 rounded-md hover:bg-muted">
                                <div>
                                    <span className="font-medium">{team.name}</span>
                                    <Badge variant="outline" className="ml-2 font-mono">{team.id}</Badge>
                                </div>
                                <Button variant="ghost" size="icon" onClick={() => handleDeleteItem('team', team.id)}>
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                     <span className="sr-only">Delete {team.name}</span>
                                </Button>
                            </div>
                        )) : <p className="text-center text-sm text-muted-foreground p-4">No teams created yet.</p>}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};

const WorshipSetSettingsForm = () => {
    const [settings, setSettings] = useLocalStorage<WorshipSetSettings>('fmw-worship-settings', INITIAL_WORSHIP_SETTINGS);

    const handleFrequencyChange = (field: keyof Omit<WorshipSetSettings, 'genreDiversity'>, value: string) => {
        setSettings(prev => ({...prev, [field]: Number(value) }));
    };
    
    const handleDiversityChange = (genre: keyof WorshipSetSettings['genreDiversity'], value: string) => {
        setSettings(prev => ({
            ...prev,
            genreDiversity: {
                ...prev.genreDiversity,
                [genre]: Number(value),
            }
        }));
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Worship Set Settings</CardTitle>
                <CardDescription>Define targets for your worship service planning. These will be used to generate scorecards and reports.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-8">
                <div className="space-y-4">
                    <h3 className="text-lg font-medium">New Song Introduction Frequency</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="new-songs-week">Songs per Week</Label>
                            <Input id="new-songs-week" type="number" value={settings.newSongsPerWeek} onChange={e => handleFrequencyChange('newSongsPerWeek', e.target.value)} />
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="new-songs-month">Songs per Month</Label>
                            <Input id="new-songs-month" type="number" value={settings.newSongsPerMonth} onChange={e => handleFrequencyChange('newSongsPerMonth', e.target.value)} />
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="new-songs-quarter">Songs per Quarter</Label>
                            <Input id="new-songs-quarter" type="number" value={settings.newSongsPerQuarter} onChange={e => handleFrequencyChange('newSongsPerQuarter', e.target.value)} />
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="new-songs-year">Songs per Year</Label>
                            <Input id="new-songs-year" type="number" value={settings.newSongsPerYear} onChange={e => handleFrequencyChange('newSongsPerYear', e.target.value)} />
                        </div>
                    </div>
                </div>
                 <div className="space-y-4">
                    <h3 className="text-lg font-medium">Desired Genre Diversity (%)</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="genre-contemporary">Contemporary</Label>
                            <Input id="genre-contemporary" type="number" value={settings.genreDiversity.contemporary} onChange={e => handleDiversityChange('contemporary', e.target.value)} />
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="genre-gospel">Gospel</Label>
                            <Input id="genre-gospel" type="number" value={settings.genreDiversity.gospel} onChange={e => handleDiversityChange('gospel', e.target.value)} />
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="genre-hymn">Hymn / Traditional</Label>
                            <Input id="genre-hymn" type="number" value={settings.genreDiversity.hymn} onChange={e => handleDiversityChange('hymn', e.target.value)} />
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};


export function SettingsPage({ onFetchVideos }: { onFetchVideos: () => void }) {
    type SettingsView = 'api' | 'church' | 'users' | 'roles-teams' | 'worship-sets';
    const [activeView, setActiveView] = useState<SettingsView>('api');
    const { toast } = useToast();

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        toast({
            title: "Settings Saved",
            description: "Your information has been updated locally.",
        });
    };

    const renderContent = () => {
        switch (activeView) {
            case 'api':
                return <ApiSettingsForm onFetchVideos={onFetchVideos} />;
            case 'church':
                return <ChurchInfoForm />;
            case 'users':
                return <UserManagement />;
            case 'roles-teams':
                return <RolesAndTeamsManagement />;
            case 'worship-sets':
                return <WorshipSetSettingsForm />;
            default:
                return null;
        }
    };

    const NavButton = ({ view, label, icon: Icon }: { view: SettingsView, label: string, icon: React.ElementType }) => (
        <Button
            variant={activeView === view ? 'secondary' : 'ghost'}
            onClick={() => setActiveView(view)}
            className="w-full justify-start"
        >
            <Icon className="mr-2 h-4 w-4" />
            {label}
        </Button>
    );

    return (
        <div className="space-y-8 animate-in fade-in-50 duration-500">
            <div className="flex items-center gap-4">
                <SidebarTrigger />
                <h2 className="text-3xl font-bold tracking-tight">Settings</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-8 items-start">
                <nav className="space-y-2 md:sticky md:top-24">
                   <NavButton view="api" label="API & Data" icon={KeyRound} />
                   <NavButton view="church" label="Church Info" icon={Building} />
                   <NavButton view="users" label="Users" icon={Users} />
                   <NavButton view="roles-teams" label="Roles & Teams" icon={Shield} />
                   <NavButton view="worship-sets" label="Worship Sets" icon={Music} />
                </nav>
                <div className="grid gap-8">
                    <form onSubmit={handleSubmit}>
                        {renderContent()}
                        {activeView !== 'api' && (
                            <div className="flex justify-end mt-8">
                                <Button type="submit">Save Settings</Button>
                            </div>
                        )}
                    </form>
                </div>
            </div>
        </div>
    );
}

    

    