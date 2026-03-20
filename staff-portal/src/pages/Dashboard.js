import { useNavigate } from 'react-router-dom';
import React, { useState, useEffect } from 'react';
import { Calendar, dateFnsLocalizer } from 'react-big-calendar';
import { format, parse, startOfWeek, getDay } from 'date-fns';
import enAU from 'date-fns/locale/en-AU';
import { supabase } from '../supabaseClient';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import './Dashboard.css';

const locales = { 'en-AU': enAU };
const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales,
});

function Dashboard({ session }) {
  const [jobs, setJobs] = useState([]);
  const [view, setView] = useState('week');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchJobs();
  }, [session]);

  const fetchJobs = async () => {
    const { data, error } = await supabase
      .from('jobs')
      .select('*')
      .order('start_date', { ascending: true });

    if (error) {
      console.error('Error fetching jobs:', error);
    } else {
      const events = data.map(job => ({
        id: job.id,
        title: `${job.job_id} - ${job.client_name}`,
        start: new Date(`${job.start_date}T${job.start_time}`),
        end: new Date(`${job.start_date}T${job.finish_time}`),
        resource: job,
      }));
      setJobs(events);
    }
    setLoading(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

   const handleSelectEvent = (event) => {
    navigate(`/job/${event.id}`);
 };

  if (loading) {
    return <div className="loading">Loading jobs...</div>;
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <h1>🚧 My Jobs</h1>
        <button onClick={handleLogout} className="logout-btn">Logout</button>
      </header>

      <div className="calendar-container">
        <Calendar
          localizer={localizer}
          events={jobs}
          startAccessor="start"
          endAccessor="end"
          style={{ height: 'calc(100vh - 120px)' }}
          view={view}
          onView={setView}
          views={['month', 'week', 'day', 'agenda']}
          onSelectEvent={handleSelectEvent}
          eventPropGetter={() => ({
            style: {
              backgroundColor: '#f59e0b',
              borderRadius: '4px',
              border: 'none',
              color: 'white',
            },
          })}
        />
      </div>
    </div>
  );
}

export default Dashboard;