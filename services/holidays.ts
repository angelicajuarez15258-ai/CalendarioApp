export interface Holiday {
  date: string;
  localName: string;
  name: string;
  countryCode: string;
  fixed: boolean;
  global: boolean;
  counties: string[] | null;
  launchYear: number | null;
  types: string[];
}

export interface DayInfo {
  dayOfWeek: string;
  dayOfWeekNumber: number;
  weekNumber: number;
  isWeekend: boolean;
  isHoliday: boolean;
  holidayName?: string;
  moonPhase?: string;
}

const NAGER_API = 'https://date.nager.at/api/v3';

export const holidaysService = {
  /**
   * Obtener festivos de un país y año
   * @param year Año (ejemplo: 2024)
   * @param countryCode Código del país (MX, US, ES, etc)
   */
  async getHolidays(year: number, countryCode: string = 'MX'): Promise<Holiday[]> {
    try {
      const response = await fetch(`${NAGER_API}/PublicHolidays/${year}/${countryCode}`);
      if (!response.ok) {
        throw new Error('Error al obtener festivos');
      }
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error al cargar festivos:', error);
      return [];
    }
  },

  /**
   * Verificar si una fecha es festivo
   * @param date Fecha en formato YYYY-MM-DD
   * @param countryCode Código del país
   */
  async isHoliday(date: string, countryCode: string = 'MX'): Promise<boolean> {
    try {
      const response = await fetch(`${NAGER_API}/IsTodayPublicHoliday/${countryCode}?date=${date}`);
      return response.status === 200;
    } catch (error) {
      console.error('Error al verificar festivo:', error);
      return false;
    }
  },

  /**
   * Obtener festivos de hoy
   * @param countryCode Código del país
   */
  async getTodayHolidays(countryCode: string = 'MX'): Promise<Holiday[]> {
    try {
      const response = await fetch(`${NAGER_API}/NextPublicHolidays/${countryCode}`);
      if (!response.ok) {
        throw new Error('Error al obtener festivos');
      }
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error al cargar festivos de hoy:', error);
      return [];
    }
  },

  /**
   * Obtener próximos festivos
   * @param countryCode Código del país
   */
  async getNextHolidays(countryCode: string = 'MX'): Promise<Holiday[]> {
    try {
      const response = await fetch(`${NAGER_API}/NextPublicHolidays/${countryCode}`);
      if (!response.ok) {
        throw new Error('Error al obtener próximos festivos');
      }
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error al cargar próximos festivos:', error);
      return [];
    }
  },

  /**
   * Obtener países disponibles
   */
  async getAvailableCountries(): Promise<{ countryCode: string; name: string }[]> {
    try {
      const response = await fetch(`${NAGER_API}/AvailableCountries`);
      if (!response.ok) {
        throw new Error('Error al obtener países');
      }
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error al cargar países:', error);
      return [];
    }
  },

  /**
   * Obtener información detallada de un día
   * @param date Fecha
   */
  getDayInfo(date: Date): DayInfo {
    const daysOfWeek = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    const dayOfWeekNumber = date.getDay();
    const dayOfWeek = daysOfWeek[dayOfWeekNumber];
    
    // Calcular número de semana del año
    const startOfYear = new Date(date.getFullYear(), 0, 1);
    const days = Math.floor((date.getTime() - startOfYear.getTime()) / (24 * 60 * 60 * 1000));
    const weekNumber = Math.ceil((days + startOfYear.getDay() + 1) / 7);
    
    const isWeekend = dayOfWeekNumber === 0 || dayOfWeekNumber === 6;
    
    return {
      dayOfWeek,
      dayOfWeekNumber,
      weekNumber,
      isWeekend,
      isHoliday: false, // Se actualiza con la API
    };
  },

  /**
   * Buscar festivos por nombre
   * @param holidays Lista de festivos
   * @param searchTerm Término de búsqueda
   */
  searchHolidays(holidays: Holiday[], searchTerm: string): Holiday[] {
    const term = searchTerm.toLowerCase();
    return holidays.filter(
      h => 
        h.name.toLowerCase().includes(term) || 
        h.localName.toLowerCase().includes(term)
    );
  },

  /**
   * Filtrar festivos por mes
   * @param holidays Lista de festivos
   * @param month Mes (1-12)
   */
  filterByMonth(holidays: Holiday[], month: number): Holiday[] {
    return holidays.filter(h => {
      const holidayMonth = new Date(h.date).getMonth() + 1;
      return holidayMonth === month;
    });
  },

  /**
   * Obtener festivos de un rango de fechas
   * @param holidays Lista de festivos
   * @param startDate Fecha inicio
   * @param endDate Fecha fin
   */
  filterByDateRange(holidays: Holiday[], startDate: string, endDate: string): Holiday[] {
    return holidays.filter(h => h.date >= startDate && h.date <= endDate);
  },
};
