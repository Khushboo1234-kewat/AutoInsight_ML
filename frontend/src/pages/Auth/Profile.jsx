import { Award, Briefcase, Calendar, ChevronRight, Mail, MapPin, Shield, User, Camera, Settings, Activity, Brain, Database, Target } from 'lucide-react';
import React from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';

export default function Profile() {
    const { user } = useSelector(state => state.auth);
    const navigate = useNavigate();

    // Mock stats
    const stats = [
        { label: 'Models Trained', value: 12, icon: Brain, color: 'text-blue-500', bg: 'bg-blue-50' },
        { label: 'Datasets', value: 24, icon: Database, color: 'text-green-500', bg: 'bg-green-50' },
        { label: 'Total Predictions', value: '1.2k', icon: Target, color: 'text-purple-500', bg: 'bg-purple-50' },
        { label: 'Avg Accuracy', value: '94.2%', icon: Activity, color: 'text-pink-500', bg: 'bg-pink-50' },
    ];

    const badges = [
        { name: 'Model Master', icon: Award, color: 'text-yellow-500' },
        { name: 'Data Wizard', icon: Brain, color: 'text-blue-500' },
        { name: 'Early Adopter', icon: Shield, color: 'text-green-500' },
    ];

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-pink-50">
            {/* Profile Header */}
            <div className="relative h-64 bg-gradient-to-r from-blue-600 to-pink-500">
                <div className="absolute -bottom-16 left-8 md:left-16 flex items-end gap-6">
                    <div className="relative">
                        <div className="w-32 h-32 md:w-40 md:h-40 rounded-full border-4 border-white bg-white shadow-xl overflow-hidden">
                            <div className="w-full h-full bg-gradient-to-br from-blue-400 to-pink-400 flex items-center justify-center">
                                <User size={64} className="text-white opacity-80" />
                            </div>
                        </div>
                        <button className="absolute bottom-2 right-2 p-2 bg-white rounded-full shadow-lg hover:bg-slate-50 transition-colors border border-slate-200">
                            <Camera size={20} className="text-slate-600" />
                        </button>
                    </div>
                    <div className="mb-4">
                        <h1 className="text-3xl font-extrabold text-white drop-shadow-md">{user?.name || 'Local Admin'}</h1>
                        <p className="text-blue-50 font-medium flex items-center gap-1">
                            <Briefcase size={16} /> Data Scientist • Senior Analyst
                        </p>
                    </div>
                </div>
                <div className="absolute bottom-4 right-8 flex gap-3">
                    <Button variant="outline" className="bg-white/10 text-white border-white/20 hover:bg-white/20" onClick={() => navigate('/settings')}>
                        <Settings size={18} className="mr-2" />
                        Edit Profile
                    </Button>
                </div>
            </div>

            <div className="pt-24 px-8 md:px-16 pb-12 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column: Info & Badges */}
                <div className="space-y-6">
                    <Card className="p-6">
                        <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                            <User size={18} className="text-blue-500" />
                            About Me
                        </h3>
                        <p className="text-slate-600 text-sm leading-relaxed">
                            Passionate about deriving insights from complex datasets. Expert in AutoML pipelines and model explainability. 
                            Currently refining predictors for the AutoInsight platform.
                        </p>
                        <div className="mt-6 space-y-4">
                            <div className="flex items-center gap-3 text-slate-600 text-sm">
                                <Mail size={16} className="text-blue-400" />
                                {user?.email || 'admin@local.com'}
                            </div>
                            <div className="flex items-center gap-3 text-slate-600 text-sm">
                                <MapPin size={16} className="text-pink-400" />
                                Bangalore, India
                            </div>
                            <div className="flex items-center gap-3 text-slate-600 text-sm">
                                <Calendar size={16} className="text-slate-400" />
                                Joined March 2024
                            </div>
                        </div>
                    </Card>

                    <Card className="p-6">
                        <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                            <Award size={18} className="text-yellow-500" />
                            Achievements
                        </h3>
                        <div className="flex flex-wrap gap-3">
                            {badges.map((badge, i) => {
                                const Icon = badge.icon;
                                return (
                                    <div key={i} className="flex flex-col items-center gap-2 p-3 rounded-xl bg-slate-50 border border-slate-100 w-[100px] hover:scale-105 transition-transform cursor-pointer">
                                        <Icon size={24} className={badge.color} />
                                        <span className="text-[10px] font-bold text-center text-slate-700 uppercase">{badge.name}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </Card>
                </div>

                {/* Right Column: Stats & Activity */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Stats Grid */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {stats.map((stat, i) => {
                            const Icon = stat.icon;
                            return (
                                <Card key={i} className="p-4 border-none shadow-sm hover:shadow-md transition-shadow">
                                    <div className={`w-10 h-10 ${stat.bg} ${stat.color} rounded-lg flex items-center justify-center mb-3`}>
                                        <Icon size={22} />
                                    </div>
                                    <h4 className="text-2xl font-black text-slate-800">{stat.value}</h4>
                                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">{stat.label}</p>
                                </Card>
                            );
                        })}
                    </div>

                    {/* Skill Progress */}
                    <Card className="p-6">
                        <h3 className="text-lg font-bold text-slate-800 mb-6 font-primary">Technical Proficiency</h3>
                        <div className="space-y-6">
                            {[
                                { skill: 'Machine Learning', level: 92, color: 'bg-blue-500' },
                                { skill: 'Data Preprocessing', level: 85, color: 'bg-pink-500' },
                                { skill: 'Deep Learning', level: 78, color: 'bg-purple-500' },
                                { skill: 'Feature Engineering', level: 88, color: 'bg-teal-500' },
                            ].map((s, i) => (
                                <div key={i} className="space-y-2">
                                    <div className="flex justify-between text-sm">
                                        <span className="font-bold text-slate-700">{s.skill}</span>
                                        <span className="text-slate-500">{s.level}%</span>
                                    </div>
                                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                                        <div 
                                            className={`h-full ${s.color} rounded-full transition-all duration-1000`} 
                                            style={{ width: `${s.level}%` }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </Card>

                    {/* Recent Projects */}
                    <Card className="p-6">
                        <h3 className="text-lg font-bold text-slate-800 mb-4">Current Projects</h3>
                        <div className="space-y-3">
                            {[
                                { name: 'Customer Churn Prediction', status: 'Active', color: 'blue' },
                                { name: 'Insurance Premium Optimizer', status: 'Completed', color: 'green' },
                                { name: 'Healthcare ROI Analytics', status: 'Draft', color: 'slate' },
                            ].map((p, i) => (
                                <div key={i} className="flex items-center justify-between p-4 rounded-xl border border-blue-50 hover:border-blue-200 hover:bg-blue-50/30 transition-all cursor-pointer group">
                                    <div className="flex items-center gap-4">
                                        <div className={`w-2 h-10 rounded-full ${p.color === 'blue' ? 'bg-blue-400' : p.color === 'green' ? 'bg-green-400' : 'bg-slate-300'}`} />
                                        <div>
                                            <p className="font-bold text-slate-800 text-sm group-hover:text-blue-600 transition-colors">{p.name}</p>
                                            <p className="text-xs text-slate-500 italic">Created 2 days ago</p>
                                        </div>
                                    </div>
                                    <ChevronRight size={18} className="text-slate-300 group-hover:text-blue-400 transition-all" />
                                </div>
                            ))}
                        </div>
                    </Card>
                </div>
            </div>
        </div>
    );
}
