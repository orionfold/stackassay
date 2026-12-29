/**
 * The tool catalog for the Tool-count cliff experiment: 120 plausible personal-assistant tools in 12 domains,
 * written so that neighbours are easy to confuse (send an email vs send a chat message, create vs update an event,
 * search flights vs search trains). Definitions follow the OpenAI/OpenRouter function-tool format.
 */

type Param = 'string' | 'number' | 'boolean' | string[]

export interface CatalogTool {
  name: string
  domain: string
  description: string
  params: Record<string, Param>
  required: string[]
}

const t = (domain: string, name: string, description: string, params: Record<string, Param>, required = Object.keys(params)): CatalogTool => ({
  domain,
  name,
  description,
  params,
  required,
})

export const CATALOG: CatalogTool[] = [
  // Calendar
  t('calendar', 'calendar_create_event', 'Create a new calendar event with a title, start time and optional attendees.', { title: 'string', start: 'string', duration_minutes: 'number', attendees: 'string' }, ['title', 'start']),
  t('calendar', 'calendar_update_event', 'Change the time, title or attendees of an existing calendar event.', { event_id: 'string', start: 'string', title: 'string' }, ['event_id']),
  t('calendar', 'calendar_cancel_event', 'Cancel an existing calendar event and notify its attendees.', { event_id: 'string', message: 'string' }, ['event_id']),
  t('calendar', 'calendar_list_events', 'List calendar events between two dates.', { from: 'string', to: 'string' }),
  t('calendar', 'calendar_find_free_time', 'Find open time slots shared by several people.', { attendees: 'string', duration_minutes: 'number', within_days: 'number' }, ['attendees', 'duration_minutes']),
  t('calendar', 'calendar_rsvp', 'Accept, decline or tentatively accept a meeting invitation.', { event_id: 'string', response: ['accept', 'decline', 'tentative'] }),
  t('calendar', 'calendar_set_out_of_office', 'Block the calendar as out of office and auto-decline meetings for a date range.', { from: 'string', to: 'string' }),
  t('calendar', 'calendar_add_video_link', 'Add a video-call link to an existing calendar event.', { event_id: 'string', provider: ['meet', 'zoom', 'teams'] }),
  t('calendar', 'calendar_share', 'Share your calendar with another person at a permission level.', { person: 'string', level: ['free_busy', 'read', 'edit'] }),
  t('calendar', 'calendar_set_working_hours', 'Set the hours when meetings may be scheduled.', { start: 'string', end: 'string' }),
  // Reminders and tasks
  t('tasks', 'reminder_create', 'Set a reminder that alerts the user at a specific time.', { text: 'string', at: 'string' }),
  t('tasks', 'reminder_delete', 'Delete a reminder.', { reminder_id: 'string' }),
  t('tasks', 'reminder_snooze', 'Postpone a reminder that is going off.', { reminder_id: 'string', minutes: 'number' }),
  t('tasks', 'task_add', 'Add an item to the user’s to-do list, optionally with a due date.', { title: 'string', due: 'string', list: 'string' }, ['title']),
  t('tasks', 'task_complete', 'Mark a to-do item as done.', { task_id: 'string' }),
  t('tasks', 'task_list', 'List open to-do items in a list.', { list: 'string' }, []),
  t('tasks', 'task_assign', 'Assign a to-do item to another person on a shared list.', { task_id: 'string', person: 'string' }),
  t('tasks', 'shopping_list_add', 'Add items to the shared grocery shopping list.', { items: 'string' }),
  t('tasks', 'habit_log', 'Log progress on a tracked habit, such as water intake or a workout.', { habit: 'string', amount: 'number' }),
  t('tasks', 'timer_start', 'Start a countdown timer.', { minutes: 'number', label: 'string' }, ['minutes']),
  // Email
  t('email', 'email_send', 'Send an email to one or more recipients.', { to: 'string', subject: 'string', body: 'string' }),
  t('email', 'email_reply', 'Reply to an email thread.', { thread_id: 'string', body: 'string' }),
  t('email', 'email_forward', 'Forward an email to someone else.', { message_id: 'string', to: 'string', note: 'string' }, ['message_id', 'to']),
  t('email', 'email_search', 'Search the mailbox by sender, subject or words.', { query: 'string' }),
  t('email', 'email_archive', 'Archive emails so they leave the inbox.', { message_ids: 'string' }),
  t('email', 'email_draft', 'Save an email draft without sending it.', { to: 'string', subject: 'string', body: 'string' }),
  t('email', 'email_schedule_send', 'Send an email later at a chosen time.', { to: 'string', subject: 'string', body: 'string', send_at: 'string' }),
  t('email', 'email_unsubscribe', 'Unsubscribe from a mailing list sender.', { sender: 'string' }),
  t('email', 'email_set_auto_reply', 'Turn on an automatic vacation reply.', { message: 'string', until: 'string' }),
  t('email', 'email_label', 'Apply a label or folder to emails.', { message_ids: 'string', label: 'string' }),
  // Messaging
  t('messaging', 'chat_send_message', 'Send a chat message to a person or channel in the team chat app.', { recipient: 'string', text: 'string' }),
  t('messaging', 'sms_send', 'Send a text message (SMS) to a phone number or contact.', { to: 'string', text: 'string' }),
  t('messaging', 'chat_set_status', 'Set your team-chat status and emoji.', { text: 'string', emoji: 'string', clear_after_minutes: 'number' }, ['text']),
  t('messaging', 'chat_search', 'Search team-chat history.', { query: 'string', channel: 'string' }, ['query']),
  t('messaging', 'chat_create_channel', 'Create a new team-chat channel and invite people.', { name: 'string', members: 'string' }),
  t('messaging', 'chat_pin_message', 'Pin a message in a channel.', { message_id: 'string' }),
  t('messaging', 'call_place', 'Place a phone call to a contact.', { contact: 'string' }),
  t('messaging', 'voicemail_transcribe', 'Transcribe the latest voicemails.', { count: 'number' }, []),
  t('messaging', 'chat_mute_channel', 'Mute notifications from a channel.', { channel: 'string', hours: 'number' }, ['channel']),
  t('messaging', 'chat_react', 'Add an emoji reaction to a message.', { message_id: 'string', emoji: 'string' }),
  // Files and docs
  t('files', 'file_search', 'Search the user’s cloud drive for files by name or content.', { query: 'string' }),
  t('files', 'file_share', 'Share a file with someone, with view or edit access.', { file_id: 'string', person: 'string', access: ['view', 'edit'] }),
  t('files', 'file_move', 'Move a file into a folder.', { file_id: 'string', folder: 'string' }),
  t('files', 'file_delete', 'Move a file to the trash.', { file_id: 'string' }),
  t('files', 'doc_create', 'Create a new document with a title and optional starting text.', { title: 'string', text: 'string' }, ['title']),
  t('files', 'doc_summarize', 'Summarize a document.', { file_id: 'string', length: ['short', 'long'] }, ['file_id']),
  t('files', 'doc_translate', 'Translate a document into another language.', { file_id: 'string', language: 'string' }),
  t('files', 'pdf_sign', 'Request or add an electronic signature on a PDF.', { file_id: 'string', signer: 'string' }),
  t('files', 'spreadsheet_append_row', 'Append a row of values to a spreadsheet.', { file_id: 'string', values: 'string' }),
  t('files', 'file_restore_version', 'Restore an earlier version of a file.', { file_id: 'string', version: 'string' }),
  // Payments and finance
  t('finance', 'payment_send', 'Send money to a person from the user’s wallet.', { to: 'string', amount: 'number', note: 'string' }, ['to', 'amount']),
  t('finance', 'payment_request', 'Request money from a person.', { from: 'string', amount: 'number', note: 'string' }, ['from', 'amount']),
  t('finance', 'bill_pay', 'Pay a saved biller, such as electricity or internet.', { biller: 'string', amount: 'number' }),
  t('finance', 'bank_balance', 'Get the balance of a bank account.', { account: 'string' }, []),
  t('finance', 'transactions_search', 'Search recent card and bank transactions.', { query: 'string', days: 'number' }, ['query']),
  t('finance', 'budget_set', 'Set a monthly spending budget for a category.', { category: 'string', amount: 'number' }),
  t('finance', 'card_freeze', 'Freeze or unfreeze a payment card.', { card: 'string', frozen: 'boolean' }),
  t('finance', 'expense_submit', 'Submit a work expense with a receipt for reimbursement.', { amount: 'number', merchant: 'string', category: 'string' }),
  t('finance', 'split_bill', 'Split a bill with friends and send them requests.', { amount: 'number', people: 'string' }),
  t('finance', 'currency_convert', 'Convert an amount between currencies at today’s rate.', { amount: 'number', from: 'string', to: 'string' }),
  // Travel
  t('travel', 'flight_search', 'Search flights between two airports on a date.', { origin: 'string', destination: 'string', date: 'string' }),
  t('travel', 'flight_book', 'Book a specific flight found by a search.', { flight_id: 'string', passengers: 'number' }),
  t('travel', 'flight_status', 'Get the live status of a flight by its number.', { flight_number: 'string' }),
  t('travel', 'train_search', 'Search train journeys between two stations on a date.', { origin: 'string', destination: 'string', date: 'string' }),
  t('travel', 'hotel_search', 'Search hotels in a city for given dates.', { city: 'string', check_in: 'string', nights: 'number' }),
  t('travel', 'hotel_book', 'Book a hotel room found by a search.', { hotel_id: 'string', rooms: 'number' }),
  t('travel', 'car_rental_search', 'Search rental cars at a location.', { location: 'string', pick_up: 'string', days: 'number' }),
  t('travel', 'trip_checkin', 'Check in online for a booked flight.', { booking_ref: 'string' }),
  t('travel', 'visa_requirements', 'Look up visa requirements for a citizenship and destination.', { citizenship: 'string', destination: 'string' }),
  t('travel', 'itinerary_get', 'Show the user’s upcoming trip itinerary.', { trip: 'string' }, []),
  // Local, maps and rides
  t('local', 'ride_request', 'Request a ride from a ride-hailing service.', { pickup: 'string', dropoff: 'string' }),
  t('local', 'directions_get', 'Get directions and travel time between two places.', { from: 'string', to: 'string', mode: ['drive', 'walk', 'transit', 'bike'] }, ['from', 'to']),
  t('local', 'places_search', 'Find nearby places such as restaurants, pharmacies or gyms.', { query: 'string', near: 'string' }, ['query']),
  t('local', 'restaurant_reserve', 'Reserve a table at a restaurant.', { restaurant: 'string', party_size: 'number', time: 'string' }),
  t('local', 'food_order', 'Order food delivery from a restaurant.', { restaurant: 'string', items: 'string' }),
  t('local', 'grocery_order', 'Order groceries for delivery.', { items: 'string', delivery_window: 'string' }, ['items']),
  t('local', 'parking_find', 'Find parking near a destination.', { near: 'string' }),
  t('local', 'traffic_check', 'Check current traffic on a route.', { route: 'string' }),
  t('local', 'package_track', 'Track a parcel delivery by tracking number.', { tracking_number: 'string' }),
  t('local', 'pharmacy_refill', 'Request a prescription refill at the user’s pharmacy.', { prescription: 'string' }),
  // Home
  t('home', 'lights_set', 'Turn lights on or off or set their brightness in a room.', { room: 'string', on: 'boolean', brightness: 'number' }, ['room', 'on']),
  t('home', 'thermostat_set', 'Set the thermostat temperature.', { temperature: 'number', mode: ['heat', 'cool', 'auto'] }, ['temperature']),
  t('home', 'door_lock', 'Lock or unlock a smart door lock.', { door: 'string', locked: 'boolean' }),
  t('home', 'camera_view', 'Show the live feed from a home security camera.', { camera: 'string' }),
  t('home', 'vacuum_start', 'Start the robot vacuum in a room.', { room: 'string' }, []),
  t('home', 'music_play', 'Play music by song, artist or playlist on a speaker.', { query: 'string', speaker: 'string' }, ['query']),
  t('home', 'music_pause', 'Pause the music on a speaker.', { speaker: 'string' }, []),
  t('home', 'tv_play', 'Play a show or film on the TV.', { title: 'string' }),
  t('home', 'scene_activate', 'Activate a saved home scene such as “movie night”.', { scene: 'string' }),
  t('home', 'appliance_schedule', 'Schedule an appliance such as the washer or dishwasher.', { appliance: 'string', start: 'string' }),
  // Work: CRM and tickets
  t('work', 'crm_find_contact', 'Look up a customer contact in the CRM.', { name: 'string' }),
  t('work', 'crm_log_activity', 'Log a call or meeting with a customer in the CRM.', { contact_id: 'string', summary: 'string' }),
  t('work', 'crm_update_deal', 'Update the stage or value of a sales deal.', { deal_id: 'string', stage: 'string', value: 'number' }, ['deal_id']),
  t('work', 'ticket_create', 'Open a support ticket for a customer issue.', { title: 'string', description: 'string', priority: ['low', 'normal', 'high', 'urgent'] }, ['title', 'description']),
  t('work', 'ticket_update', 'Change the status or assignee of a support ticket.', { ticket_id: 'string', status: 'string', assignee: 'string' }, ['ticket_id']),
  t('work', 'ticket_search', 'Search support tickets.', { query: 'string' }),
  t('work', 'issue_create', 'Create an engineering issue in the bug tracker.', { title: 'string', body: 'string', labels: 'string' }, ['title']),
  t('work', 'pr_review_request', 'Request a code review on a pull request.', { pr: 'string', reviewer: 'string' }),
  t('work', 'deploy_status', 'Check the status of the latest deployment.', { service: 'string' }),
  t('work', 'oncall_who', 'Find who is on call for a service.', { service: 'string' }),
  // HR and admin
  t('admin', 'timeoff_request', 'Request paid time off from work.', { from: 'string', to: 'string', reason: 'string' }, ['from', 'to']),
  t('admin', 'timeoff_balance', 'Check remaining paid time off.', {}, []),
  t('admin', 'payslip_get', 'Get the latest payslip.', { month: 'string' }, []),
  t('admin', 'benefits_enroll', 'Enroll in or change a work benefit.', { benefit: 'string' }),
  t('admin', 'room_book', 'Book a meeting room in the office.', { room: 'string', start: 'string', duration_minutes: 'number' }),
  t('admin', 'desk_book', 'Book a hot desk in the office for a day.', { date: 'string', floor: 'string' }, ['date']),
  t('admin', 'it_reset_password', 'Start a password reset for a work account.', { system: 'string' }),
  t('admin', 'visitor_register', 'Register a visitor at the office front desk.', { name: 'string', date: 'string' }),
  t('admin', 'policy_search', 'Search the company policy handbook.', { query: 'string' }),
  t('admin', 'org_chart_lookup', 'Find a colleague’s manager, team and title.', { person: 'string' }),
  // Info
  t('info', 'weather_get', 'Get the weather forecast for a place and day.', { place: 'string', day: 'string' }, ['place']),
  t('info', 'news_headlines', 'Get the latest news headlines on a topic.', { topic: 'string' }, []),
  t('info', 'web_search', 'Search the web.', { query: 'string' }),
  t('info', 'stock_quote', 'Get the latest price of a stock or fund.', { ticker: 'string' }),
  t('info', 'sports_score', 'Get the latest score or schedule for a team.', { team: 'string' }),
  t('info', 'definition_lookup', 'Look up the definition of a word.', { word: 'string' }),
  t('info', 'unit_convert', 'Convert between units of measure.', { value: 'number', from: 'string', to: 'string' }),
  t('info', 'calculator', 'Evaluate an arithmetic expression.', { expression: 'string' }),
  t('info', 'timezone_convert', 'Convert a time between time zones.', { time: 'string', from_zone: 'string', to_zone: 'string' }),
  t('info', 'recipe_search', 'Find recipes by dish or ingredients.', { query: 'string' }),
]

/** OpenAI/OpenRouter function-tool definition. */
export function toToolDef(c: CatalogTool) {
  return {
    type: 'function' as const,
    function: {
      name: c.name,
      description: c.description,
      parameters: {
        type: 'object',
        properties: Object.fromEntries(
          Object.entries(c.params).map(([k, v]) => [k, Array.isArray(v) ? { type: 'string', enum: v } : { type: v }]),
        ),
        required: c.required,
      },
    },
  }
}
