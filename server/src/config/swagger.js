import env from './env.js';

const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'ClinicQ API Documentation',
    version: '1.0.0',
    description:
      'Smart Clinic Appointment, Live Queue & Digital Prescription Platform REST API across Public, Patient, Doctor, Receptionist, and Admin actors.',
  },
  servers: [
    {
      url: `${env.serverUrl}/api`,
      description: 'ClinicQ API Server',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      ApiSuccess: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string' },
          data: { type: 'object' },
        },
      },
      ApiError: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string' },
          errors: { type: 'array', items: { type: 'object' } },
        },
      },
    },
  },
  tags: [
    { name: 'Auth & Public', description: 'Registration, login, doctors, departments, slots' },
    { name: 'Patient', description: 'Booking, payments, live queue, prescriptions, reports' },
    { name: 'Doctor', description: 'Schedule, leaves, call-next, consultation, prescriptions' },
    { name: 'Receptionist', description: 'Walk-ins, check-ins, live queue, cash payments' },
    { name: 'Admin', description: 'Staff management, departments, appointments, analytics' },
  ],
  paths: {
    '/auth/register': {
      post: {
        tags: ['Auth & Public'],
        summary: 'Register a new patient account',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password', 'phone'],
                properties: {
                  name: { type: 'string', example: 'Aarav Sharma' },
                  email: { type: 'string', example: 'aarav@example.com' },
                  password: { type: 'string', example: 'Patient@123' },
                  phone: { type: 'string', example: '9876501234' },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Patient registered with JWT token' } },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth & Public'],
        summary: 'Log in as any actor (admin, doctor, receptionist, patient)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', example: 'admin@clinicq.in' },
                  password: { type: 'string', example: 'Admin@123' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Authenticated user and JWT token' } },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Auth & Public'],
        summary: 'Get currently authenticated user profile',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Current user details' } },
      },
    },
    '/departments': {
      get: {
        tags: ['Auth & Public'],
        summary: 'List all clinic departments',
        responses: { 200: { description: 'Departments array' } },
      },
    },
    '/doctors': {
      get: {
        tags: ['Auth & Public'],
        summary: 'List active doctors with filters and pagination',
        parameters: [
          { name: 'department', in: 'query', schema: { type: 'string' } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'maxFee', in: 'query', schema: { type: 'number' } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 12 } },
        ],
        responses: { 200: { description: 'Paginated doctors list' } },
      },
    },
    '/doctors/{id}': {
      get: {
        tags: ['Auth & Public'],
        summary: 'Get doctor profile details',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Doctor profile' } },
      },
    },
    '/doctors/{id}/slots': {
      get: {
        tags: ['Patient'],
        summary: 'Generate available slots for a doctor on a given date',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          {
            name: 'date',
            in: 'query',
            required: true,
            schema: { type: 'string', example: '2026-12-05' },
          },
        ],
        responses: { 200: { description: 'Available slots array' } },
      },
    },
    '/appointments': {
      post: {
        tags: ['Patient'],
        summary: 'Book an appointment slot (conflict-safe via partial unique index)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['doctorId', 'date', 'slotStart'],
                properties: {
                  doctorId: { type: 'string' },
                  date: { type: 'string', example: '2026-12-05' },
                  slotStart: { type: 'string', example: '10:00' },
                  reason: { type: 'string', example: 'Routine cardiac checkup' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Appointment booked (payment pending)' },
          409: { description: 'Double-booking slot conflict' },
        },
      },
    },
    '/appointments/my': {
      get: {
        tags: ['Patient'],
        summary: "Get authenticated patient's appointments",
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Paginated appointments' } },
      },
    },
    '/appointments/{id}/reschedule': {
      put: {
        tags: ['Patient'],
        summary: 'Reschedule own BOOKED appointment',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['date', 'slotStart'],
                properties: {
                  date: { type: 'string', example: '2026-12-06' },
                  slotStart: { type: 'string', example: '11:00' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Appointment rescheduled' } },
      },
    },
    '/appointments/{id}/cancel': {
      patch: {
        tags: ['Patient', 'Receptionist'],
        summary: 'Cancel appointment (patient >2h rule enforced; receptionist unrestricted)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Appointment cancelled' } },
      },
    },
    '/appointments/{id}/check-in': {
      patch: {
        tags: ['Receptionist'],
        summary: 'Check in patient and assign daily doctor token number',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Patient checked in with token number' } },
      },
    },
    '/appointments/{id}/status': {
      patch: {
        tags: ['Doctor'],
        summary: 'Update status of doctor’s own appointment',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['status'],
                properties: {
                  status: {
                    type: 'string',
                    enum: ['IN_PROGRESS', 'COMPLETED', 'NO_SHOW', 'CANCELLED'],
                  },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Status updated' } },
      },
    },
    '/payments/create-order': {
      post: {
        tags: ['Patient'],
        summary: 'Create Razorpay order for an appointment',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['appointmentId'],
                properties: { appointmentId: { type: 'string' } },
              },
            },
          },
        },
        responses: { 200: { description: 'Razorpay order payload' } },
      },
    },
    '/payments/verify': {
      post: {
        tags: ['Patient'],
        summary: 'Verify Razorpay HMAC-SHA256 payment signature',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['appointmentId', 'razorpay_order_id'],
                properties: {
                  appointmentId: { type: 'string' },
                  razorpay_order_id: { type: 'string' },
                  razorpay_payment_id: { type: 'string' },
                  razorpay_signature: { type: 'string' },
                  demoMode: { type: 'boolean' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Payment verified' } },
      },
    },
    '/payments/cash': {
      post: {
        tags: ['Receptionist'],
        summary: 'Record cash payment for an appointment',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['appointmentId'],
                properties: { appointmentId: { type: 'string' } },
              },
            },
          },
        },
        responses: { 200: { description: 'Cash payment recorded' } },
      },
    },
    '/queue/my-position': {
      get: {
        tags: ['Patient'],
        summary: 'Get live queue position and wait estimate for today',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Queue positions' } },
      },
    },
    '/queue/call-next': {
      patch: {
        tags: ['Doctor'],
        summary: 'Call next checked-in patient in queue',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Next patient marked IN_PROGRESS' } },
      },
    },
    '/prescriptions': {
      post: {
        tags: ['Doctor'],
        summary: 'Create digital prescription for own appointment',
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Prescription created' } },
      },
    },
    '/prescriptions/my': {
      get: {
        tags: ['Patient'],
        summary: 'List patient prescriptions',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Prescriptions list' } },
      },
    },
    '/prescriptions/{id}/pdf': {
      get: {
        tags: ['Patient', 'Doctor', 'Admin'],
        summary: 'Download digital prescription as PDF',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'PDF binary stream' } },
      },
    },
    '/reports': {
      post: {
        tags: ['Patient'],
        summary: 'Upload medical report (PDF/image) via Cloudinary or local fallback',
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Report uploaded' } },
      },
    },
    '/reports/my': {
      get: {
        tags: ['Patient'],
        summary: 'List patient medical reports',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Reports list' } },
      },
    },
    '/users/profile': {
      put: {
        tags: ['Patient'],
        summary: 'Update authenticated user profile',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Profile updated' } },
      },
    },
    '/doctor/appointments': {
      get: {
        tags: ['Doctor'],
        summary: "Get doctor's appointments (defaults to today)",
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Doctor appointments' } },
      },
    },
    '/doctor/availability': {
      put: {
        tags: ['Doctor'],
        summary: 'Update weekly availability schedule and slot duration',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Availability updated' } },
      },
    },
    '/doctor/leave': {
      post: {
        tags: ['Doctor'],
        summary: 'Add or remove a doctor leave date',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Leave updated' } },
      },
    },
    '/doctor/patients/{id}/history': {
      get: {
        tags: ['Doctor'],
        summary: 'View medical history for a doctor’s own patient',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Patient history, prescriptions, reports' } },
      },
    },
    '/reception/walk-in': {
      post: {
        tags: ['Receptionist'],
        summary: 'Register walk-in patient and check into live queue',
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Walk-in registered with token' } },
      },
    },
    '/reception/queue': {
      get: {
        tags: ['Receptionist'],
        summary: 'Get today’s live queue boards across doctors',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Live queues' } },
      },
    },
    '/admin/doctors': {
      post: {
        tags: ['Admin'],
        summary: 'Create doctor user and profile',
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Doctor created' } },
      },
    },
    '/admin/receptionists': {
      post: {
        tags: ['Admin'],
        summary: 'Create receptionist user',
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Receptionist created' } },
      },
    },
    '/admin/users': {
      get: {
        tags: ['Admin'],
        summary: 'List all clinic users with pagination and role filters',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Users list' } },
      },
    },
    '/admin/users/{id}/status': {
      patch: {
        tags: ['Admin'],
        summary: 'Block or unblock a user account',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'User status updated' } },
      },
    },
    '/admin/departments': {
      post: {
        tags: ['Admin'],
        summary: 'Create a new department',
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Department created' } },
      },
    },
    '/admin/departments/{id}': {
      put: {
        tags: ['Admin'],
        summary: 'Update department',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Department updated' } },
      },
      delete: {
        tags: ['Admin'],
        summary: 'Delete department (if no doctors assigned)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Department deleted' } },
      },
    },
    '/admin/appointments': {
      get: {
        tags: ['Admin'],
        summary: 'View all clinic appointments',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'All appointments' } },
      },
    },
    '/admin/analytics': {
      get: {
        tags: ['Admin'],
        summary: 'Get clinic analytics (appointments/day, revenue/month, top doctors, status breakdown)',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Analytics metrics' } },
      },
    },
  },
};

export default swaggerSpec;
