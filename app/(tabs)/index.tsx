
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import * as Notifications from 'expo-notifications';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
export default function HomeScreen() {
const [prescriptionImage, setPrescriptionImage] = useState<string | null>(null);
const [analysisResult, setAnalysisResult] = useState('');
const [loading, setLoading] = useState(false);
const [language, setLanguage] = useState("English");
const [showLanguage, setShowLanguage] = useState(false);

const [savedPrescription, setSavedPrescription] = useState(false);
useEffect(() => {
  const setupNotifications = async () => {
    try {
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('medicine-reminders', {
          name: 'Medicine Reminders',
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 250, 250, 250],
        });
      }

      await Notifications.requestPermissionsAsync();
    } catch (error) {
      console.log('NOTIFICATION SETUP ERROR:', error);
    }
  };

  setupNotifications();
}, []);
const savePrescription = async (imageUri: string, result: string) => {
  try {
    await AsyncStorage.setItem(
      'savedPrescription',
      JSON.stringify({
        imageUri: imageUri,
        analysisResult: result,
      })
    );

    setSavedPrescription(true);
    console.log('Prescription saved successfully');
  } catch (error) {
    console.log('SAVE ERROR:', error);
  }
};

useEffect(() => {
  const loadSavedPrescription = async () => {
    try {
      const saved = await AsyncStorage.getItem('savedPrescription');

      if (saved) {
        const data = JSON.parse(saved);

        setPrescriptionImage(data.imageUri);
        setAnalysisResult(data.analysisResult);
        setSavedPrescription(true);

        console.log('Saved prescription loaded');
      }
    } catch (error) {
      console.log('LOAD ERROR:', error);
    }
  };

  loadSavedPrescription();
}, []);
const scheduleReminder = async () => {
  try {
    const { status } = await Notifications.requestPermissionsAsync();

    if (status !== 'granted') {
      Alert.alert(
        'Notification Permission',
        'Please allow notifications for medicine reminders.'
      );
      return;
    }

    // Android notification channel
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('medicine-reminders', {
        name: 'Medicine Reminders',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        sound: 'default',
      });
    }

    await Notifications.scheduleNotificationAsync({
      content: {
        title: '💊 Medicine Reminder',
        body: 'It is time to take your medicine.',
        sound: 'default',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 60,
        repeats: false,
        channelId: 'medicine-reminders',
      },
    });

    Alert.alert(
      'Reminder Set',
      'You will receive a medicine reminder in 1 minute.'
    );
  } catch (error) {
    console.log('REMINDER ERROR:', error);
    Alert.alert(
      'Reminder Error',
      'Could not set the medicine reminder.'
    );
  }
};

 const scanPrescription = async () => {
  const permission =
    await ImagePicker.requestCameraPermissionsAsync();

  if (!permission.granted) {
    Alert.alert(
      'Camera Permission',
      'Camera permission is required to scan your prescription.'
    );
    return;
  }

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    quality: 1,
    base64: true,
  });

  if (result.canceled) {
    return;
  }

  const asset = result.assets[0];

  setPrescriptionImage(asset.uri);

  if (!asset.base64) {
    Alert.alert('Error', 'Could not read the scanned image.');
    return;
  }

  try {
    setLoading(true);
    setAnalysisResult('');

    const response = await fetch(
      "http://192.168.1.13:3000/analyze-prescription",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          imageBase64: asset.base64,
          mimeType: asset.mimeType || "image/jpeg",
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Analysis failed");
    }

    const cleanResult = (data.result || "No result received.")
  .replace(/\*\*/g, "")
  .replace(/^#+\s*/gm, "");

setAnalysisResult(cleanResult);
await savePrescription(asset.uri, cleanResult);
  } catch (error: any) {
    console.log('SCAN GEMINI ERROR:', error);

    Alert.alert(
      'Gemini Error',
      error?.message || 'Something went wrong.'
    );

  } finally {
    setLoading(false);
  }
};

  const uploadPrescription = async () => {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    quality: 1,
    base64: true,
  });

  if (!result.canceled) {
    const asset = result.assets[0];

    setPrescriptionImage(asset.uri);

    if (!asset.base64) {
      Alert.alert('Error', 'Could not read the selected image.');
      return;
    }

    try {
      setLoading(true);
      setAnalysisResult('');
 await new Promise(resolve => setTimeout(resolve, 1500));
    const response = await fetch("http://192.168.1.13:3000/analyze-prescription", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    imageBase64: asset.base64,
    mimeType: asset.mimeType || "image/jpeg",
  }),
});

const data = await response.json();

if (!response.ok) {
  throw new Error(data.error || "Analysis failed");
}

const cleanResult = (data.result || "No result received.")
  .replace(/\*\*/g, "")
  .replace(/^#+\s*/gm, "");

setAnalysisResult(cleanResult);
await savePrescription(asset.uri, cleanResult);

   } catch (error: any) {
  console.log('GEMINI ACTUAL ERROR:', error);

  Alert.alert(
    'Gemini Error',
    error?.message || JSON.stringify(error)
  );
}finally {
      setLoading(false);
    }
  }
};

  return (
    <SafeAreaView style={styles.container}>
  <ScrollView
    contentContainerStyle={styles.scrollContent}
    showsVerticalScrollIndicator={false}
  >

        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.appName}>MediScanAI</Text>
            <Text style={styles.tagline}>
              Understand your prescription easily
            </Text>
          </View>

          <View style={styles.logoCircle}>
            <Ionicons name="medical" size={28} color="#ffffff" />
          </View>
        </View>

        {/* Welcome Card */}
        <View style={styles.welcomeCard}>
          <Text style={styles.welcomeTitle}>Welcome 👋</Text>

          <Text style={styles.welcomeText}>
            Scan your prescription and get simple information about your
            medicines, their purpose and dosage timing.
          </Text>
        </View>

        {/* Main Scan Button */}
        <TouchableOpacity
  style={styles.scanButton}
  onPress={scanPrescription}
>
  <View style={styles.scanIcon}>
    <Ionicons name="camera-outline" size={32} color="#ffffff" />
  </View>

  <View>
    <Text style={styles.scanTitle}>Scan Prescription</Text>
    <Text style={styles.scanSubtitle}>
      Take a photo of your prescription
    </Text>
  </View>

  <Ionicons
    name="chevron-forward"
    size={25}
    color="#ffffff"
  />
</TouchableOpacity>

        {/* Upload Button */}
        <TouchableOpacity
  style={styles.uploadButton}
  onPress={uploadPrescription}
>
  <Ionicons
    name="cloud-upload-outline"
    size={28}
    color="#1E6F78"
  />

  <View style={styles.uploadTextContainer}>
    <Text style={styles.uploadTitle}>Upload Prescription</Text>
    <Text style={styles.uploadSubtitle}>
      Choose an image from your gallery
    </Text>
  </View>

  <Ionicons
    name="chevron-forward"
    size={23}
    color="#1E6F78"
  />
</TouchableOpacity>
{prescriptionImage && (
  <View style={styles.previewContainer}>
    <Text style={styles.previewTitle}>Prescription Preview</Text>

    <Image
      source={{ uri: prescriptionImage }}
      style={styles.previewImage}
      resizeMode="contain"
    />
  </View>
)}
        {/* Features */}
        <Text style={styles.sectionTitle}>What MediScanAI can do</Text>

        <View style={styles.featureRow}>

          <View style={styles.featureCard}>
            <View style={styles.featureIcon}>
              <Ionicons
                name="document-text-outline"
                size={27}
                color="#1E6F78"
              />
            </View>

            <Text style={styles.featureTitle}>Read</Text>
            <Text style={styles.featureText}>
              Read prescription details
            </Text>
          </View>

          <View style={styles.featureCard}>
            <View style={styles.featureIcon}>
              <Ionicons
                name="medical-outline"
                size={27}
                color="#1E6F78"
              />
            </View>

            <Text style={styles.featureTitle}>Medicines</Text>
            <Text style={styles.featureText}>
              Identify prescribed medicines
            </Text>
          </View>

        </View>

        <View style={styles.featureRow}>

          <View style={styles.featureCard}>
            <View style={styles.featureIcon}>
              <Ionicons
                name="information-circle-outline"
                size={27}
                color="#1E6F78"
              />
            </View>

            <Text style={styles.featureTitle}>Understand</Text>
            <Text style={styles.featureText}>
              Know medicine purposes
            </Text>
          </View>

          <View style={styles.featureCard}>
            <View style={styles.featureIcon}>
              <Ionicons
                name="alarm-outline"
                size={27}
                color="#1E6F78"
              />
            </View>

            <Text style={styles.featureTitle}>Reminders</Text>
            <Text style={styles.featureText}>
              Remember medicine timings
            </Text>
          </View>

        </View>
{/* Language */}

<TouchableOpacity
  style={styles.languageCard}
  onPress={() => setShowLanguage(!showLanguage)}
>
  <Ionicons
    name="language-outline"
    size={27}
    color="#1E6F78"
  />

  <View style={styles.languageText}>
    <Text style={styles.languageTitle}>
      Language
    </Text>

    <Text style={styles.languageSubtitle}>
      {language}
    </Text>
  </View>

  <Ionicons
    name="chevron-forward"
    size={23}
    color="#1E6F78"
  />
</TouchableOpacity>


{showLanguage && (
  <View style={styles.languageOptions}>

    <TouchableOpacity
      onPress={() => {
        setLanguage("English");
        setShowLanguage(false);
      }}
    >
      <Text style={styles.optionText}>
        English
      </Text>
    </TouchableOpacity>


    <TouchableOpacity
      onPress={() => {
        setLanguage("اردو");
        setShowLanguage(false);
      }}
    >
      <Text style={styles.optionText}>
        اردو
      </Text>
    </TouchableOpacity>

  </View>
)}
{savedPrescription && (
  <View style={styles.savedCard}>
    <View style={styles.savedIcon}>
      <Ionicons
        name="checkmark-circle"
        size={28}
        color="#1E6F78"
      />
    </View>

    <View style={styles.savedTextContainer}>
      <Text style={styles.savedTitle}>
        Prescription Saved
      </Text>

      <Text style={styles.savedSubtitle}>
        Your prescription and AI analysis are saved on this device.
      </Text>
    </View>
  </View>
)}

{/* AI Analysis Result */}

{loading && (
  <View style={styles.resultCard}>
    <Text style={styles.resultTitle}>
      Analyzing Prescription...
    </Text>

    <Text style={styles.resultText}>
      Gemini AI is reading your prescription. Please wait...
    </Text>
  </View>
)}


{analysisResult !== '' && !loading && (

  <>
    <Text style={styles.resultTitle}>
      AI Prescription Analysis
    </Text>

    {analysisResult
      .split(/(?=MEDICINE\s*\d+|Medicine\s*\d+)/i)
      .filter(item => item.trim())
      .map((item, index) => (

        <View
          key={index}
          style={styles.medicineCard}
        >

          <Text style={styles.medicineTitle}>
            💊 Medicine {index + 1}
          </Text>

          <Text style={styles.resultText}>
            {item
              .replace(/MEDICINE\s*\d+|Medicine\s*\d+/i, "")
              .trim()
            }
          </Text>

          <TouchableOpacity
            style={styles.reminderButton}
            onPress={scheduleReminder}
          >
            <Ionicons
              name="alarm-outline"
              size={22}
              color="#ffffff"
            />

            <Text style={styles.reminderButtonText}>
              Set Reminder
            </Text>
          </TouchableOpacity>

        </View>

      ))
    }
  </>
)}

        {/* Bottom Note */}
        <Text style={styles.note}>
          MediScanAI helps you understand your prescription.
          Always follow your doctor's instructions.
        </Text>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7FAFA',
  },

 scrollContent: {
  paddingHorizontal: 20,
  paddingTop: 50,
  paddingBottom: 40,
},
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 25,
  },

  appName: {
    fontSize: 30,
    fontWeight: '800',
    color: '#123F46',
  },

  tagline: {
    fontSize: 14,
    color: '#6B7C80',
    marginTop: 4,
  },

  logoCircle: {
    width: 55,
    height: 55,
    borderRadius: 28,
    backgroundColor: '#1E6F78',
    justifyContent: 'center',
    alignItems: 'center',
  },

  welcomeCard: {
    backgroundColor: '#E5F3F4',
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
  },

  welcomeTitle: {
    fontSize: 23,
    fontWeight: '700',
    color: '#123F46',
    marginBottom: 8,
  },

  welcomeText: {
    fontSize: 15,
    lineHeight: 23,
    color: '#52676B',
  },

  scanButton: {
    backgroundColor: '#1E6F78',
    borderRadius: 18,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },

  scanIcon: {
    width: 55,
    height: 55,
    borderRadius: 15,
    backgroundColor: '#2D818A',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },

  scanTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
  },

  scanSubtitle: {
    color: '#D7EFF1',
    fontSize: 12,
    marginTop: 4,
  },

  uploadButton: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#D8E4E5',
    marginBottom: 28,
  },

  uploadTextContainer: {
    flex: 1,
    marginLeft: 14,
  },

  uploadTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#123F46',
  },

  uploadSubtitle: {
    fontSize: 12,
    color: '#718184',
    marginTop: 4,
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#123F46',
    marginBottom: 14,
  },

  featureRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },

  featureCard: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 17,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E0E8E9',
  },

  featureIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#E5F3F4',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },

  featureTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#123F46',
    marginBottom: 5,
  },

  featureText: {
    fontSize: 12,
    lineHeight: 17,
    color: '#718184',
  },

  languageCard: {
    backgroundColor: '#ffffff',
    borderRadius: 17,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#D8E4E5',
    marginTop: 10,
  },
savedCard: {
  backgroundColor: '#E5F3F4',
  borderRadius: 17,
  padding: 16,
  flexDirection: 'row',
  alignItems: 'center',
  borderWidth: 1,
  borderColor: '#C8E1E3',
  marginTop: 12,
},

savedIcon: {
  width: 48,
  height: 48,
  borderRadius: 14,
  backgroundColor: '#ffffff',
  justifyContent: 'center',
  alignItems: 'center',
},

savedTextContainer: {
  flex: 1,
  marginLeft: 12,
},

savedTitle: {
  fontSize: 16,
  fontWeight: '700',
  color: '#123F46',
},

savedSubtitle: {
  fontSize: 12,
  lineHeight: 17,
  color: '#718184',
  marginTop: 3,
},
  languageText: {
    flex: 1,
    marginLeft: 14,
  },

  languageTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#123F46',
  },

  languageSubtitle: {
    fontSize: 13,
    color: '#718184',
    marginTop: 4,
  },
previewContainer: {
  backgroundColor: '#ffffff',
  borderRadius: 18,
  padding: 15,
  marginBottom: 25,
  borderWidth: 1,
  borderColor: '#D8E4E5',
},

previewTitle: {
  fontSize: 17,
  fontWeight: '700',
  color: '#123F46',
  marginBottom: 12,
},

previewImage: {
  width: '100%',
  height: 300,
  borderRadius: 12,
},

resultCard: {
  backgroundColor: '#E5F3F4',
  borderRadius: 18,
  padding: 18,
  marginTop: 20,
  marginBottom: 10,
  borderWidth: 1,
  borderColor: '#C8E1E3',
},

resultTitle: {
  fontSize: 19,
  fontWeight: '700',
  color: '#123F46',
  marginBottom: 10,
},

resultText: {
  fontSize: 14,
  lineHeight: 22,
  color: '#52676B',
},
medicineCard: {
  backgroundColor: '#ffffff',
  borderRadius: 15,
  padding: 15,
  marginTop: 12,
  borderWidth: 1,
  borderColor: '#D8E4E5',
},

medicineTitle: {
  fontSize: 17,
  fontWeight: '700',
  color: '#123F46',
  marginBottom: 8,
},

reminderButton: {
  backgroundColor: '#1E6F78',
  borderRadius: 12,
  padding: 12,
  marginTop: 12,
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
},

reminderButtonText: {
  color: '#ffffff',
  fontSize: 14,
  fontWeight: '700',
  marginLeft: 8,
},

languageOptions: {
  backgroundColor: "#ffffff",
  borderRadius: 15,
  padding: 15,
  marginTop: 8,
  borderWidth: 1,
  borderColor: "#D8E4E5",
},

optionText: {
  fontSize: 16,
  color: "#123F46",
  paddingVertical: 10,
},
  note: {
    textAlign: 'center',
    fontSize: 11,
    lineHeight: 17,
    color: '#8A989A',
    marginTop: 25,
    paddingHorizontal: 15,
  },
});