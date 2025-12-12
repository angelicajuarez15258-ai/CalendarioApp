import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Modal,
  TextInput,
  Switch,
  Alert,
  StatusBar,
  ActivityIndicator,
  Animated,
  Dimensions,
} from 'react-native';
import { storageService } from './services/storage';
import { holidaysService, Holiday } from './services/holidays';
import { Event } from './types';

const { width } = Dimensions.get('window');

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<'calendar' | 'events' | 'holidays'>('calendar');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useState<Event[]>([]);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [loadingHolidays, setLoadingHolidays] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCountry, setSelectedCountry] = useState('MX');
  const [fabAnimation] = useState(new Animated.Value(0));
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    date: '',
    time: '12:00',
    reminder: false,
    reminderTime: '30',
  });

  useEffect(() => {
    loadEvents();
    loadHolidays();
    animateFab();
  }, []);

  useEffect(() => {
    loadHolidays();
  }, [currentDate, selectedCountry]);

  const animateFab = () => {
    Animated.spring(fabAnimation, {
      toValue: 1,
      tension: 50,
      friction: 7,
      useNativeDriver: true,
    }).start();
  };

  const loadEvents = async () => {
    const loaded = await storageService.getEvents();
    setEvents(loaded);
  };

  const loadHolidays = async () => {
    setLoadingHolidays(true);
    const year = currentDate.getFullYear();
    const holidaysList = await holidaysService.getHolidays(year, selectedCountry);
    setHolidays(holidaysList);
    setLoadingHolidays(false);
  };

  const getEventsForDate = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    
    return events.filter(event => event.date === dateStr);
  };

  const getHolidayForDate = (date: Date): Holiday | null => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    
    return holidays.find(h => h.date === dateStr) || null;
  };

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();
    
    return { daysInMonth, startingDayOfWeek };
  };

  const changeMonth = (delta: number) => {
    const newDate = new Date(currentDate);
    newDate.setMonth(newDate.getMonth() + delta);
    setCurrentDate(newDate);
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const openEventModal = (date: Date, event?: Event) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;

    if (event) {
      setEditingEvent(event);
      setFormData({
        title: event.title,
        description: event.description,
        date: event.date,
        time: event.time,
        reminder: event.reminder,
        reminderTime: event.reminderTime,
      });
    } else {
      setEditingEvent(null);
      setFormData({
        title: '',
        description: '',
        date: dateStr,
        time: '12:00',
        reminder: false,
        reminderTime: '30',
      });
    }
    setModalVisible(true);
  };

  const handleSaveEvent = async () => {
    if (!formData.title.trim()) {
      Alert.alert('⚠️ Error', 'Por favor ingresa un título para el evento');
      return;
    }

    const eventData: Event = {
      id: editingEvent?.id || Date.now().toString(),
      title: formData.title,
      description: formData.description,
      date: formData.date,
      time: formData.time,
      reminder: formData.reminder,
      reminderTime: formData.reminderTime,
    };

    if (editingEvent) {
      await storageService.updateEvent(editingEvent.id, eventData);
    } else {
      await storageService.addEvent(eventData);
    }

    await loadEvents();
    setModalVisible(false);
    Alert.alert('✅ Éxito', editingEvent ? '¡Evento actualizado!' : '¡Evento creado!');
  };

  const handleDeleteEvent = () => {
    if (editingEvent) {
      Alert.alert(
        '🗑️ Eliminar Evento',
        `¿Estás seguro de eliminar "${editingEvent.title}"?`,
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Eliminar',
            style: 'destructive',
            onPress: async () => {
              await storageService.deleteEvent(editingEvent.id);
              await loadEvents();
              setModalVisible(false);
              Alert.alert('✅', 'Evento eliminado correctamente');
            },
          },
        ]
      );
    }
  };

  const getEventStats = () => {
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    
    const todayEvents = events.filter(e => e.date === todayStr).length;
    const upcomingEvents = events.filter(e => e.date >= todayStr).length;
    const withReminders = events.filter(e => e.reminder).length;
    
    return { todayEvents, upcomingEvents, withReminders };
  };

  const renderCalendar = () => {
    const { daysInMonth, startingDayOfWeek } = getDaysInMonth(currentDate);
    const days = [];
    
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(<View key={`empty-${i}`} style={styles.emptyDay} />);
    }
    
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
      const dateEvents = getEventsForDate(date);
      const holiday = getHolidayForDate(date);
      const isToday = new Date().toDateString() === date.toDateString();
      const dayInfo = holidaysService.getDayInfo(date);
      
      days.push(
        <TouchableOpacity
          key={day}
          style={[
            styles.day,
            isToday && styles.today,
            dayInfo.isWeekend && styles.weekend,
            holiday && styles.holidayDay,
            dateEvents.length > 0 && styles.hasEvents,
          ]}
          onPress={() => openEventModal(date)}
          activeOpacity={0.7}
        >
          <Text style={[
            styles.dayText, 
            isToday && styles.todayText,
            holiday && styles.holidayText
          ]}>
            {day}
          </Text>
          <View style={styles.indicatorsRow}>
            {holiday && <Text style={styles.holidayIndicator}>🎉</Text>}
            {dateEvents.length > 0 && (
              <View style={styles.eventBadge}>
                <Text style={styles.eventBadgeText}>{dateEvents.length}</Text>
              </View>
            )}
          </View>
        </TouchableOpacity>
      );
    }
    
    return days;
  };

  const renderHolidaysList = () => {
    const filtered = searchTerm
      ? holidaysService.searchHolidays(holidays, searchTerm)
      : holidays;

    const sorted = [...filtered].sort((a, b) => a.date.localeCompare(b.date));
    const monthlyHolidays = holidaysService.filterByMonth(sorted, currentDate.getMonth() + 1);

    return (
      <View style={styles.holidaysContainer}>
        <View style={styles.countrySelector}>
          <Text style={styles.sectionTitle}>🌍 Selecciona un país</Text>
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            style={styles.countryScrollView}
            keyboardShouldPersistTaps="always"
          >
            {[
              { code: 'MX', name: '🇲🇽 México' },
              { code: 'US', name: '🇺🇸 USA' },
              { code: 'ES', name: '🇪🇸 España' },
              { code: 'AR', name: '🇦🇷 Argentina' },
              { code: 'CO', name: '🇨🇴 Colombia' },
              { code: 'CL', name: '🇨🇱 Chile' },
              { code: 'BR', name: '🇧🇷 Brasil' },
              { code: 'PE', name: '🇵🇪 Perú' },
            ].map(country => (
              <TouchableOpacity
                key={country.code}
                style={[
                  styles.countryButton,
                  selectedCountry === country.code && styles.countryButtonActive
                ]}
                onPress={() => setSelectedCountry(country.code)}
              >
                <Text style={[
                  styles.countryButtonText,
                  selectedCountry === country.code && styles.countryButtonTextActive
                ]}>
                  {country.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <View style={styles.statsCard}>
          <Text style={styles.statsTitle}>📊 Estadísticas</Text>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{monthlyHolidays.length}</Text>
              <Text style={styles.statLabel}>Este mes</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{sorted.length}</Text>
              <Text style={styles.statLabel}>En el año</Text>
            </View>
          </View>
        </View>

        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar festivos..."
            placeholderTextColor="#94a3b8"
            value={searchTerm}
            onChangeText={setSearchTerm}
          />
          {searchTerm ? (
            <TouchableOpacity onPress={() => setSearchTerm('')}>
              <Text style={styles.clearButton}>✕</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {loadingHolidays ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#7c3aed" />
            <Text style={styles.loadingText}>Cargando festivos...</Text>
          </View>
        ) : sorted.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>📅</Text>
            <Text style={styles.emptyText}>
              {searchTerm ? 'No se encontraron festivos' : 'No hay festivos disponibles'}
            </Text>
          </View>
        ) : (
          <ScrollView style={styles.holidaysList} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="always">
            {sorted.map((holiday, index) => (
              <View key={index} style={styles.holidayCard}>
                <View style={styles.holidayCardHeader}>
                  <Text style={styles.holidayEmoji}>🎉</Text>
                  <View style={styles.holidayInfo}>
                    <Text style={styles.holidayName}>{holiday.localName}</Text>
                    <Text style={styles.holidayNameEn}>{holiday.name}</Text>
                  </View>
                  {holiday.global && (
                    <View style={styles.globalBadge}>
                      <Text style={styles.globalBadgeText}>Nacional</Text>
                    </View>
                  )}
                </View>
                <View style={styles.holidayDateRow}>
                  <Text style={styles.holidayDate}>
                    📅 {new Date(holiday.date + 'T12:00:00').toLocaleDateString('es-MX', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long'
                    })}
                  </Text>
                </View>
              </View>
            ))}
          </ScrollView>
        )}
      </View>
    );
  };

  const renderEventsList = () => {
    const filtered = searchTerm
      ? events.filter(e => 
          e.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          e.description.toLowerCase().includes(searchTerm.toLowerCase())
        )
      : events;

    const sorted = [...filtered].sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return a.time.localeCompare(b.time);
    });

    const stats = getEventStats();

    return (
      <View style={styles.eventsContainer}>
        <View style={styles.statsCard}>
          <Text style={styles.statsTitle}>📊 Tus eventos</Text>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{stats.todayEvents}</Text>
              <Text style={styles.statLabel}>Hoy</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{stats.upcomingEvents}</Text>
              <Text style={styles.statLabel}>Próximos</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{stats.withReminders}</Text>
              <Text style={styles.statLabel}>Con alarma</Text>
            </View>
          </View>
        </View>

        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar eventos..."
            placeholderTextColor="#94a3b8"
            value={searchTerm}
            onChangeText={setSearchTerm}
          />
          {searchTerm ? (
            <TouchableOpacity onPress={() => setSearchTerm('')}>
              <Text style={styles.clearButton}>✕</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {sorted.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>📝</Text>
            <Text style={styles.emptyText}>
              {searchTerm ? 'No se encontraron eventos' : 'No tienes eventos'}
            </Text>
            <Text style={styles.emptySubtext}>
              Toca el botón + para crear tu primer evento
            </Text>
          </View>
        ) : (
          <ScrollView style={styles.eventsList} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="always">
            {sorted.map(event => (
              <TouchableOpacity
                key={event.id}
                style={styles.eventCard}
                onPress={() => {
                  const [year, month, day] = event.date.split('-');
                  const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
                  openEventModal(date, event);
                }}
                activeOpacity={0.7}
              >
                <View style={styles.eventCardHeader}>
                  <Text style={styles.eventTitle}>{event.title}</Text>
                  {event.reminder && (
                    <View style={styles.reminderBadge}>
                      <Text style={styles.reminderText}>🔔</Text>
                    </View>
                  )}
                </View>
                {event.description ? (
                  <Text style={styles.eventDescription} numberOfLines={2}>
                    {event.description}
                  </Text>
                ) : null}
                <View style={styles.eventFooter}>
                  <Text style={styles.eventDate}>
                    📅 {new Date(event.date + 'T12:00:00').toLocaleDateString('es-MX', {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'short'
                    })}
                  </Text>
                  <Text style={styles.eventTime}>🕐 {event.time}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </View>
    );
  };

  const monthNames = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

  const fabScale = fabAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      
      {/* Header Mejorado */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Mi Calendario</Text>
          <Text style={styles.headerSubtitle}>
            {events.length} eventos • {holidays.length} festivos {currentDate.getFullYear()}
          </Text>
        </View>
        <TouchableOpacity style={styles.todayButton} onPress={goToToday}>
          <Text style={styles.todayButtonText}>Hoy</Text>
        </TouchableOpacity>
      </View>

      {/* Tabs Mejoradas */}
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false} 
        style={styles.tabs}
        contentContainerStyle={styles.tabsContent}
        keyboardShouldPersistTaps="always"
      >
        <TouchableOpacity
          style={[styles.tab, currentScreen === 'calendar' && styles.tabActive]}
          onPress={() => setCurrentScreen('calendar')}
        >
          <Text style={styles.tabEmoji}>📅</Text>
          <Text style={[styles.tabText, currentScreen === 'calendar' && styles.tabTextActive]}>
            Calendario
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, currentScreen === 'events' && styles.tabActive]}
          onPress={() => setCurrentScreen('events')}
        >
          <Text style={styles.tabEmoji}>📋</Text>
          <Text style={[styles.tabText, currentScreen === 'events' && styles.tabTextActive]}>
            Eventos
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, currentScreen === 'holidays' && styles.tabActive]}
          onPress={() => setCurrentScreen('holidays')}
        >
          <Text style={styles.tabEmoji}>🎉</Text>
          <Text style={[styles.tabText, currentScreen === 'holidays' && styles.tabTextActive]}>
            Festivos
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Content */}
      {currentScreen === 'calendar' ? (
        <View style={styles.calendarContainer}>
          <View style={styles.monthHeader}>
            <TouchableOpacity onPress={() => changeMonth(-1)} style={styles.monthButton}>
              <Text style={styles.monthButtonText}>◀</Text>
            </TouchableOpacity>
            <View style={styles.monthTitleContainer}>
              <Text style={styles.monthText}>
                {monthNames[currentDate.getMonth()]}
              </Text>
              <Text style={styles.yearText}>{currentDate.getFullYear()}</Text>
            </View>
            <TouchableOpacity onPress={() => changeMonth(1)} style={styles.monthButton}>
              <Text style={styles.monthButtonText}>▶</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.weekDaysHeader}>
            {['D', 'L', 'M', 'M', 'J', 'V', 'S'].map((day, i) => (
              <Text key={i} style={[styles.weekDay, (i === 0 || i === 6) && styles.weekendDay]}>
                {day}
              </Text>
            ))}
          </View>

          <ScrollView style={styles.calendarScroll} showsVerticalScrollIndicator={false}>
            <View style={styles.calendar}>
              {renderCalendar()}
            </View>
          </ScrollView>

          <Animated.View style={[styles.fab, { transform: [{ scale: fabScale }] }]}>
            <TouchableOpacity
              style={styles.fabButton}
              onPress={() => openEventModal(new Date())}
              activeOpacity={0.8}
            >
              <Text style={styles.fabText}>+</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      ) : currentScreen === 'events' ? (
        renderEventsList()
      ) : (
        renderHolidaysList()
      )}

      {/* Modal Mejorado */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>
                  {editingEvent ? '✏️ Editar' : '➕ Nuevo'} Evento
                </Text>
                <Text style={styles.modalSubtitle}>
                  {formData.date}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.closeButton}>
                <Text style={styles.closeButtonText}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.form} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="always">
              <View style={styles.formGroup}>
                <Text style={styles.label}>📝 Título *</Text>
                <TextInput
                  style={styles.input}
                  value={formData.title}
                  onChangeText={(text) => setFormData({ ...formData, title: text })}
                  placeholder="Ej: Reunión de trabajo"
                  placeholderTextColor="#94a3b8"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>📄 Descripción</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={formData.description}
                  onChangeText={(text) => setFormData({ ...formData, description: text })}
                  placeholder="Agrega detalles del evento..."
                  placeholderTextColor="#94a3b8"
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />
              </View>

              <View style={styles.formRow}>
                <View style={[styles.formGroup, styles.formHalf]}>
                  <Text style={styles.label}>📅 Fecha</Text>
                  <TextInput
                    style={styles.input}
                    value={formData.date}
                    onChangeText={(text) => setFormData({ ...formData, date: text })}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor="#94a3b8"
                  />
                </View>

                <View style={[styles.formGroup, styles.formHalf]}>
                  <Text style={styles.label}>🕐 Hora</Text>
                  <TextInput
                    style={styles.input}
                    value={formData.time}
                    onChangeText={(text) => setFormData({ ...formData, time: text })}
                    placeholder="HH:MM"
                    placeholderTextColor="#94a3b8"
                  />
                </View>
              </View>

              <View style={styles.switchContainer}>
                <View style={styles.switchLeft}>
                  <Text style={styles.switchLabel}>🔔 Recordatorio</Text>
                  <Text style={styles.switchSubtext}>Recibir notificación</Text>
                </View>
                <Switch
                  value={formData.reminder}
                  onValueChange={(value) => setFormData({ ...formData, reminder: value })}
                  trackColor={{ false: '#cbd5e1', true: '#a78bfa' }}
                  thumbColor={formData.reminder ? '#7c3aed' : '#f1f5f9'}
                />
              </View>

              {formData.reminder && (
                <View style={styles.formGroup}>
                  <Text style={styles.label}>⏰ Recordar antes</Text>
                  <View style={styles.reminderOptions}>
                    {['5', '15', '30', '60'].map((minutes) => (
                      <TouchableOpacity
                        key={minutes}
                        style={[
                          styles.reminderOption,
                          formData.reminderTime === minutes && styles.reminderOptionActive
                        ]}
                        onPress={() => setFormData({ ...formData, reminderTime: minutes })}
                      >
                        <Text style={[
                          styles.reminderOptionText,
                          formData.reminderTime === minutes && styles.reminderOptionTextActive
                        ]}>
                          {minutes} min
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}
            </ScrollView>

            <View style={styles.modalActions}>
              {editingEvent && (
                <TouchableOpacity style={styles.deleteBtn} onPress={handleDeleteEvent}>
                  <Text style={styles.deleteBtnText}>🗑️ Eliminar</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity 
                style={[styles.saveBtn, !editingEvent && styles.saveBtnFull]} 
                onPress={handleSaveEvent}
              >
                <Text style={styles.saveBtnText}>
                  {editingEvent ? '✓ Actualizar' : '✓ Guardar'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    backgroundColor: '#fff',
    padding: 20,
    paddingTop: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 4,
  },
  todayButton: {
    backgroundColor: '#7c3aed',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  todayButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  tabs: {
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  tabsContent: {
    paddingHorizontal: 10,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  tabActive: {
    borderBottomWidth: 2,
    borderBottomColor: '#7c3aed',
  },
  tabEmoji: {
    fontSize: 18,
    marginRight: 6,
  },
  tabText: {
    fontSize: 14,
    color: '#475569',
  },
  tabTextActive: {
    color: '#0f172a',
    fontWeight: '600',
  },
  calendarContainer: {
    flex: 1,
    padding: 12,
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  monthButton: {
    padding: 8,
  },
  monthButtonText: {
    fontSize: 18,
    color: '#64748b',
  },
  monthTitleContainer: {
    alignItems: 'center',
  },
  monthText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
  },
  yearText: {
    fontSize: 12,
    color: '#64748b',
  },
  weekDaysHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    marginBottom: 6,
  },
  weekDay: {
    width: (width - 48) / 7,
    textAlign: 'center',
    color: '#94a3b8',
    fontWeight: '600',
  },
  weekendDay: {
    color: '#ef4444',
  },
  calendarScroll: {
    flex: 1,
  },
  calendar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  emptyDay: {
    width: (width - 48) / 7,
    height: 60,
  },
  day: {
    width: (width - 48) / 7,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
    borderRadius: 8,
  },
  today: {
    backgroundColor: '#eef2ff',
  },
  weekend: {},
  holidayDay: {},
  hasEvents: {},
  dayText: {
    color: '#0f172a',
  },
  todayText: {
    color: '#312e81',
    fontWeight: '700',
  },
  holidayText: {
    color: '#b91c1c',
  },
  indicatorsRow: {
    position: 'absolute',
    bottom: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  holidayIndicator: {
    fontSize: 12,
  },
  eventBadge: {
    backgroundColor: '#7c3aed',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
  },
  eventBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  holidaysContainer: {
    padding: 12,
  },
  countrySelector: {
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 8,
  },
  countryScrollView: {
    marginTop: 6,
  },
  countryButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
    marginRight: 8,
  },
  countryButtonActive: {
    backgroundColor: '#7c3aed',
  },
  countryButtonText: {
    color: '#0f172a',
  },
  countryButtonTextActive: {
    color: '#fff',
  },
  statsCard: {
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 10,
    marginBottom: 12,
  },
  statsTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 8,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statNumber: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
  },
  statLabel: {
    fontSize: 12,
    color: '#64748b',
  },
  statDivider: {
    width: 1,
    height: 36,
    backgroundColor: '#e2e8f0',
    marginHorizontal: 8,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    marginBottom: 12,
  },
  searchIcon: {
    marginRight: 8,
    fontSize: 16,
  },
  searchInput: {
    flex: 1,
    color: '#0f172a',
  },
  clearButton: {
    marginLeft: 8,
    color: '#94a3b8',
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  loadingText: {
    marginTop: 8,
    color: '#64748b',
  },
  emptyState: {
    alignItems: 'center',
    padding: 24,
  },
  emptyEmoji: {
    fontSize: 40,
  },
  emptyText: {
    marginTop: 8,
    color: '#64748b',
  },
  emptySubtext: {
    marginTop: 6,
    color: '#94a3b8',
  },
  holidaysList: {},
  holidayCard: {
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 10,
    marginBottom: 10,
  },
  holidayCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  holidayEmoji: {
    fontSize: 22,
    marginRight: 8,
  },
  holidayInfo: {
    flex: 1,
  },
  holidayName: {
    fontWeight: '700',
    color: '#0f172a',
  },
  holidayNameEn: {
    color: '#64748b',
  },
  globalBadge: {
    backgroundColor: '#e6f4ff',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  globalBadgeText: {
    color: '#0369a1',
    fontSize: 12,
  },
  holidayDateRow: {
    marginTop: 8,
  },
  holidayDate: {
    color: '#64748b',
  },
  eventsContainer: {
    padding: 12,
  },
  eventsList: {},
  eventCard: {
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 10,
    marginBottom: 10,
  },
  eventCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eventTitle: {
    fontWeight: '700',
    color: '#0f172a',
  },
  reminderBadge: {
    backgroundColor: '#fff7ed',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  reminderText: {
    color: '#f97316',
  },
  eventDescription: {
    color: '#475569',
    marginTop: 6,
  },
  eventFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  eventDate: {
    color: '#64748b',
  },
  eventTime: {
    color: '#64748b',
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
  },
  fabButton: {
    backgroundColor: '#7c3aed',
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  fabText: {
    color: '#fff',
    fontSize: 28,
    lineHeight: 30,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(2,6,23,0.5)',
    justifyContent: 'center',
    padding: 16,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 12,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eef2ff',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
  },
  modalSubtitle: {
    color: '#64748b',
    fontSize: 12,
  },
  closeButton: {
    padding: 8,
  },
  closeButtonText: {
    fontSize: 18,
    color: '#64748b',
  },
  form: {
    padding: 12,
  },
  formGroup: {
    marginBottom: 12,
  },
  label: {
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#f8fafc',
    padding: 10,
    borderRadius: 8,
    color: '#0f172a',
  },
  textArea: {
    minHeight: 80,
  },
  formRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  formHalf: {
    flex: 1,
    marginRight: 8,
  },
  switchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  switchLeft: {
    flex: 1,
  },
  switchLabel: {
    fontWeight: '700',
  },
  switchSubtext: {
    color: '#64748b',
    fontSize: 12,
  },
  reminderOptions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  reminderOption: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
  },
  reminderOptionActive: {
    backgroundColor: '#7c3aed',
  },
  reminderOptionText: {
    color: '#0f172a',
  },
  reminderOptionTextActive: {
    color: '#fff',
  },
  modalActions: {
    flexDirection: 'row',
    padding: 12,
    justifyContent: 'flex-end',
    gap: 8,
  },
  deleteBtn: {
    backgroundColor: '#fee2e2',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
  },
  deleteBtnText: {
    color: '#b91c1c',
    fontWeight: '700',
  },
  saveBtn: {
    backgroundColor: '#7c3aed',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  saveBtnFull: {
    flex: 1,
  },
  saveBtnText: {
    color: '#fff',
    fontWeight: '700',
  },
});