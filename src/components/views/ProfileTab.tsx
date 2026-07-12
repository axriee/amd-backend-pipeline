import React, { useState, useEffect, useRef } from 'react';
import { User as UserIcon, Mail, Phone, Globe, Clock, Save, Camera, ChevronDown, Search } from 'lucide-react';
import { User, updateProfile } from 'firebase/auth';
import { db, auth } from '../../lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { COUNTRIES } from '../../lib/countries';
import { useLanguage } from '../../contexts/LanguageContext';
import Cropper, { Area } from 'react-easy-crop';
import { getCroppedImg } from './cropUtils';

export function ProfileTab({ user, showToast, onProfileUpdate }: { user?: User | null, showToast: (msg: string) => void, onProfileUpdate?: () => void }) {
  const { language: sysLang, setLanguage: setSysLang, t } = useLanguage();
  
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState(user?.email || '');
  const [phoneCode, setPhoneCode] = useState('+1');
  const [selectedCountryCode, setSelectedCountryCode] = useState('US');
  const [phone, setPhone] = useState('');
  const [language, setLanguage] = useState('en-US');
  const [initialLanguage, setInitialLanguage] = useState('en-US');
  const [timezone, setTimezone] = useState('UTC');
  const [initialProfile, setInitialProfile] = useState({
    firstName: '',
    lastName: '',
    username: '',
    phoneCode: '+1',
    phone: '',
    language: 'en-US',
    timezone: 'UTC'
  });
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [photoURL, setPhotoURL] = useState(user?.photoURL || '');
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showCountryDropdown, setShowCountryDropdown] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const [showCropModal, setShowCropModal] = useState(false);
  const [imageToCrop, setImageToCrop] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowCountryDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (showCountryDropdown && searchInputRef.current) {
      searchInputRef.current.focus();
      setSearchQuery(''); // reset search when opened
    }
  }, [showCountryDropdown]);

  useEffect(() => {
    if (user) {
      setPhotoURL(user.photoURL || '');
      const parts = (user.displayName || '').split(' ');
      setFirstName(parts[0] || '');
      setLastName(parts.slice(1).join(' ') || '');
      
      const fetchProfile = async () => {
        try {
          const docRef = doc(db, 'users', user.uid);
          const docSnap = await getDoc(docRef);
          let initPhoneCode = '+1';
          let initPhone = '';
          
          if (docSnap.exists()) {
            const data = docSnap.data();
            setUsername(data.username || '');
            if (data.photoURL) {
              setPhotoURL(data.photoURL);
            }
            if (data.phone) {
               const phoneParts = data.phone.split(' ');
               if (phoneParts.length > 1) {
                 setPhoneCode(phoneParts[0]);
                 initPhoneCode = phoneParts[0];
                 const matchedCountry = COUNTRIES.find(c => c.dial_code === phoneParts[0]);
                 if (matchedCountry) {
                   setSelectedCountryCode(matchedCountry.code);
                 }
                 setPhone(phoneParts.slice(1).join(' '));
                 initPhone = phoneParts.slice(1).join(' ');
               } else {
                 setPhone(data.phone);
                 initPhone = data.phone;
               }
            }
            if (data.language) {
              setLanguage(data.language);
              setInitialLanguage(data.language);
            }
            if (data.timezone) setTimezone(data.timezone);
            
            setInitialProfile({
              firstName: parts[0] || '',
              lastName: parts.slice(1).join(' ') || '',
              username: data.username || '',
              phoneCode: initPhoneCode,
              phone: initPhone,
              language: data.language || 'en-US',
              timezone: data.timezone || 'UTC'
            });
          } else {
            setInitialProfile({
              firstName: parts[0] || '',
              lastName: parts.slice(1).join(' ') || '',
              username: '',
              phoneCode: '+1',
              phone: '',
              language: 'en-US',
              timezone: 'UTC'
            });
          }
        } catch (e) {
          console.error(e);
        }
      };
      fetchProfile();
    }
  }, [user]);

  const handleLanguageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setLanguage(e.target.value);
  };
  
  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      setImageToCrop(reader.result as string);
      setShowCropModal(true);
      // Reset input so the same file can be selected again
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    };
    reader.readAsDataURL(file);
  };

  const onCropComplete = (croppedArea: Area, croppedAreaPixels: Area) => {
    setCroppedAreaPixels(croppedAreaPixels);
  };

  const handleCropSave = async () => {
    if (!imageToCrop || !croppedAreaPixels) return;
    try {
      const croppedImage = await getCroppedImg(imageToCrop, croppedAreaPixels);
      setPhotoURL(croppedImage);
      if (user) {
        const userRef = doc(db, 'users', user.uid);
        await setDoc(userRef, { photoURL: croppedImage }, { merge: true });
        showToast('Avatar updated');
        if (onProfileUpdate) onProfileUpdate();
      }
      setShowCropModal(false);
    } catch (e) {
      console.error(e);
      showToast('Failed to crop image');
    }
  };

  const hasChanges = 
    firstName !== initialProfile.firstName ||
    lastName !== initialProfile.lastName ||
    username !== initialProfile.username ||
    phoneCode !== initialProfile.phoneCode ||
    phone !== initialProfile.phone ||
    language !== initialProfile.language ||
    timezone !== initialProfile.timezone;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    
    if (!hasChanges) return;
    
    if (language !== initialLanguage) {
      setShowLanguageModal(true);
      return;
    }
    
    await performSave(true);
  };

  const performSave = async (changeSystemLanguage: boolean = true) => {
    if (!user) return;
    setIsSaving(true);
    
    try {
      if (!auth.currentUser) throw new Error("Not authenticated");
      await updateProfile(auth.currentUser, {
        displayName: `${firstName} ${lastName}`.trim(),
      });
      
      const userRef = doc(db, 'users', user.uid);
      await setDoc(userRef, {
        firstName,
        lastName,
        username,
        phone: `${phoneCode} ${phone}`.trim(),
        language: language,
        systemLanguage: changeSystemLanguage ? language : sysLang,
        timezone
      }, { merge: true });
      
      if (changeSystemLanguage && language !== initialLanguage) {
        setSysLang(language);
      }
      
      setInitialLanguage(language);
      setInitialProfile({
        firstName,
        lastName,
        username,
        phoneCode,
        phone,
        language,
        timezone
      });
      
      if (onProfileUpdate) onProfileUpdate();
      
      setSaved(true);
      showToast(t('profile.updateProfileMsg'));
      setTimeout(() => setSaved(false), 3000);
    } catch (error: any) {
      console.error(error);
      showToast(t('profile.updateFailMsg') + (error.message ? `: ${error.message}` : ''));
    } finally {
      setIsSaving(false);
    }
  };

  const filteredCountries = COUNTRIES.filter(country => 
    country.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    country.dial_code.includes(searchQuery)
  );

  const languageNameMap: Record<string, string> = {
    'en-US': 'English (US)',
    'en-GB': 'English (UK)',
    'es': 'Spanish',
    'fr': 'French',
    'de': 'German',
    'ja': 'Japanese',
    'hi': 'Hindi',
    'fil': 'Filipino',
    'zh': 'Chinese'
  };

  return (
    <>
      {showLanguageModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl p-6 max-w-sm w-full shadow-xl border border-zinc-200 dark:border-zinc-800 animate-in fade-in zoom-in-95 duration-200">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-white mb-2">{t("profile.changeSystemLang")}</h3>
            <p className="text-zinc-600 dark:text-zinc-300 mb-6">
              {t('profile.changeLangConfirm').replace(/{lang}/g, languageNameMap[language] || language)}
            </p>
            <div className="flex justify-end gap-3">
              <button 
                type="button" 
                onClick={() => {
                  setShowLanguageModal(false);
                  performSave(false);
                }}
                className="px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
              >{t("profile.no")}</button>
              <button 
                type="button" 
                onClick={() => {
                  setShowLanguageModal(false);
                  performSave(true);
                }}
                className="px-4 py-2 text-sm font-medium bg-black dark:bg-white text-white dark:text-black hover:bg-zinc-800 dark:hover:bg-zinc-200 rounded-lg transition-colors"
              >{t("profile.yesChange")}</button>
            </div>
          </div>
        </div>
      )}

      {showCropModal && imageToCrop && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl p-6 max-w-lg w-full shadow-xl border border-zinc-200 dark:border-zinc-800 animate-in fade-in zoom-in-95 duration-200 flex flex-col gap-4">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-white">Crop Avatar</h3>
            <div className="relative w-full h-64 bg-black/10 dark:bg-white/10 rounded-xl overflow-hidden">
              <Cropper
                image={imageToCrop}
                crop={crop}
                zoom={zoom}
                aspect={1}
                cropShape="round"
                showGrid={false}
                onCropChange={setCrop}
                onCropComplete={onCropComplete}
                onZoomChange={setZoom}
              />
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Zoom</label>
              <input
                type="range"
                value={zoom}
                min={1}
                max={3}
                step={0.1}
                aria-labelledby="Zoom"
                onChange={(e) => {
                  setZoom(Number(e.target.value))
                }}
                className="w-full accent-black dark:accent-white"
              />
            </div>
            <div className="flex justify-end gap-3 mt-2">
              <button 
                type="button" 
                onClick={() => {
                  setShowCropModal(false);
                  setImageToCrop(null);
                }}
                className="px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
              >Cancel</button>
              <button 
                type="button" 
                onClick={handleCropSave}
                className="px-4 py-2 text-sm font-medium bg-black dark:bg-white text-white dark:text-black hover:bg-zinc-800 dark:hover:bg-zinc-200 rounded-lg transition-colors"
              >Save Avatar</button>
            </div>
          </div>
        </div>
      )}
      <form onSubmit={handleSave} className="animate-in fade-in duration-500">
        <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm transition-colors duration-300">
          <div className="flex flex-col md:flex-row gap-8 items-start">
            <div className="flex flex-col items-center gap-3">
              <div className="w-32 h-32 rounded-full bg-zinc-100 dark:bg-zinc-800 border-4 border-white dark:border-zinc-900 shadow-lg flex items-center justify-center relative group overflow-hidden transition-colors">
                {photoURL ? (
                  <img src={photoURL} alt="Profile" loading="lazy" className="w-full h-full object-cover" />
                ) : (
                  <img src={`https://ui-avatars.com/api/?name=${user?.email || 'User'}&background=random`} alt="Profile" loading="lazy" className="w-full h-full object-cover" />
                )}
                <div onClick={() => fileInputRef.current?.click()} className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                  <Camera className="w-6 h-6 text-white" />
                </div>
              </div>
              <input type="file" ref={fileInputRef} onChange={handleAvatarChange} className="hidden" accept="image/*" />
              <button type="button" onClick={() => fileInputRef.current?.click()} className="text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white transition-colors">{t("profile.changeAvatar")}</button>
            </div>
            
            <div className="flex-1 w-full">
              <h3 className="text-lg font-medium text-zinc-900 dark:text-white mb-4">{t("profile.basicDetails")}</h3>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">{t("profile.firstName")}</label>
                    <input 
                      type="text" 
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="w-full bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-black dark:focus:border-white focus:ring-1 focus:ring-black dark:focus:ring-white transition-colors"
                      placeholder="Jane"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">{t("profile.lastName")}</label>
                    <input 
                      type="text" 
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="w-full bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-black dark:focus:border-white focus:ring-1 focus:ring-black dark:focus:ring-white transition-colors"
                      placeholder="Doe"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">{t("profile.username")}</label>
                  <input 
                    type="text" 
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-black dark:focus:border-white focus:ring-1 focus:ring-black dark:focus:ring-white transition-colors"
                    placeholder="@janedoe"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6 mt-8">
            <div>
              <h3 className="text-lg font-medium text-zinc-900 dark:text-white mb-4 flex items-center gap-2">
                <Mail className="w-5 h-5 text-zinc-400" />{t("profile.contactInfo")}</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">{t("profile.emailAddress")}</label>
                  <input 
                    type="email" 
                    value={email}
                    readOnly
                    disabled
                    className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-zinc-500 dark:text-zinc-400 focus:outline-none transition-colors cursor-not-allowed"
                    placeholder="jane@example.com"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5 flex items-center gap-2">
                    <Phone className="w-4 h-4 text-zinc-400" />
                    {t("profile.phoneNumber")}
                  </label>
                  <div className="flex gap-2">
                    <div className="relative" ref={dropdownRef}>
                      <button
                        type="button"
                        onClick={() => setShowCountryDropdown(!showCountryDropdown)}
                        className="w-[100px] h-full flex items-center justify-between gap-1 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-black dark:focus:border-white focus:ring-1 focus:ring-black dark:focus:ring-white transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          <img 
                            src={`https://flagcdn.com/w20/${selectedCountryCode.toLowerCase()}.png`} 
                            width="20" 
                            alt={selectedCountryCode}
                            loading="lazy"
                            className="rounded-sm shrink-0"
                          />
                          <span className="font-medium text-xs">{phoneCode}</span>
                        </div>
                        <ChevronDown className="w-3 h-3 text-zinc-400" />
                      </button>
                      
                      {showCountryDropdown && (
                        <div className="absolute top-full left-0 mt-1 w-64 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xl z-50 flex flex-col">
                          <div className="p-2 border-b border-zinc-100 dark:border-zinc-800">
                            <div className="relative">
                              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                              <input
                                ref={searchInputRef}
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder={t("profile.searchCountry")}
                                className="w-full pl-9 pr-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-black dark:focus:ring-white transition-colors"
                              />
                            </div>
                          </div>
                          <div className="max-h-60 overflow-y-auto py-1">
                            {filteredCountries.length > 0 ? (
                              filteredCountries.map((country) => (
                                <button
                                  key={country.code}
                                  type="button"
                                  onClick={() => {
                                    setPhoneCode(country.dial_code);
                                    setSelectedCountryCode(country.code);
                                    setShowCountryDropdown(false);
                                  }}
                                  className="w-full flex items-center gap-3 px-4 py-2 text-sm text-left hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
                                >
                                  <img 
                                    src={`https://flagcdn.com/w20/${country.code.toLowerCase()}.png`} 
                                    width="20" 
                                    alt={country.name}
                                    loading="lazy"
                                    className="rounded-sm shrink-0"
                                  />
                                  <span className="text-zinc-900 dark:text-zinc-100 truncate flex-1">{country.name}</span>
                                  <span className="text-zinc-500 dark:text-zinc-400 font-mono text-xs">{country.dial_code}</span>
                                </button>
                              ))
                            ) : (
                              <div className="px-4 py-3 text-sm text-zinc-500 text-center">{t("profile.noCountries")}</div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                    <input 
                      type="tel" 
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 15))}
                      maxLength={15}
                      className="flex-1 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-black dark:focus:border-white focus:ring-1 focus:ring-black dark:focus:ring-white transition-colors"
                      placeholder="5550000000"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm mt-8">
          <h3 className="text-lg font-medium text-zinc-900 dark:text-white mb-4 flex items-center gap-2">
            <Globe className="w-5 h-5 text-zinc-400" />{t("profile.localization")}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">{t("profile.language")}</label>
              <select 
                value={language}
                onChange={handleLanguageChange}
                className="w-full bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-black dark:focus:border-white focus:ring-1 focus:ring-black dark:focus:ring-white transition-colors appearance-none"
                style={{ backgroundImage: 'url("data:image/svg+xml,%3csvg xmlns=\'http://www.w3.org/2000/svg\' fill=\'none\' viewBox=\'0 0 20 20\'%3e%3cpath stroke=\'%236b7280\' stroke-linecap=\'round\' stroke-linejoin=\'round\' stroke-width=\'1.5\' d=\'M6 8l4 4 4-4\'/%3e%3c/svg%3e")', backgroundPosition: 'right 0.5rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.5em 1.5em', paddingRight: '2.5rem' }}
              >
                                <option value="en-US">English (US)</option>
                <option value="en-GB">English (UK)</option>
                <option value="es">Spanish</option>
                <option value="fr">French</option>
                <option value="de">German</option>
                <option value="ja">Japanese</option>
                <option value="hi">Hindi</option>
                <option value="fil">Filipino</option>
                <option value="ko">Korean</option>
                <option value="zh">Chinese</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5 flex items-center gap-2">
                <Clock className="w-4 h-4 text-zinc-400" />{t("profile.timezone")}</label>
              <select 
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-black dark:focus:border-white focus:ring-1 focus:ring-black dark:focus:ring-white transition-colors appearance-none"
                style={{ backgroundImage: 'url("data:image/svg+xml,%3csvg xmlns=\'http://www.w3.org/2000/svg\' fill=\'none\' viewBox=\'0 0 20 20\'%3e%3cpath stroke=\'%236b7280\' stroke-linecap=\'round\' stroke-linejoin=\'round\' stroke-width=\'1.5\' d=\'M6 8l4 4 4-4\'/%3e%3c/svg%3e")', backgroundPosition: 'right 0.5rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.5em 1.5em', paddingRight: '2.5rem' }}
              >
                <option value="UTC">UTC (Coordinated Universal Time)</option>
                <option value="America/New_York">Eastern Time (ET)</option>
                <option value="America/Chicago">Central Time (CT)</option>
                <option value="America/Denver">Mountain Time (MT)</option>
                <option value="America/Los_Angeles">Pacific Time (PT)</option>
                <option value="Europe/London">London (GMT/BST)</option>
                <option value="Asia/Tokyo">Tokyo (JST)</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-4">
          <button
            type="submit"
            disabled={isSaving || !hasChanges}
            className="flex items-center gap-2 px-6 py-2.5 bg-black dark:bg-white text-white dark:text-black rounded-full text-sm font-medium hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors shadow-sm disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {isSaving ? (
              <>
                <div className="w-4 h-4 border-2 border-zinc-400 border-t-white dark:border-t-black rounded-full animate-spin"></div>
                {t("profile.saving")}
              </>
            ) : saved ? (
              <>
                <Save className="w-4 h-4" />
                {t("profile.saved")}
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                {t("profile.saveChanges")}
              </>
            )}
          </button>
        </div>
      </form>
    </>
  );
}
