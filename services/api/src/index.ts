import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import dotenv from 'dotenv';
import prisma from '@idea/db';

dotenv.config();

const app = express();
const PORT = process.env.API_PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(compression());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (_, res) => {
  res.json({ 
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'idea-api'
  });
});

// Search endpoint with multiple filters
app.get('/api/search', async (req, res) => {
  try {
    const {
      q,           // keyword search (will use PGroonga in production)
      applicant,   // applicant name
      inventor,    // inventor name
      ipc,         // IPC code prefix
      fi,          // FI code
      fterm,       // F-term
      yearFrom,    // filing year from
      yearTo,      // filing year to
      status,      // application status
      eventCode,   // legal event code
      page = '1',
      limit = '50'
    } = req.query as Record<string, string>;

    const pageNum = parseInt(page, 10);
    const limitNum = Math.min(parseInt(limit, 10), 100);
    const skip = (pageNum - 1) * limitNum;

    // Build where clause
    const where: any = {};
    
    // Applicant filter
    if (applicant) {
      where.parties = {
        some: {
          role: 'applicant',
          party: {
            name: {
              contains: applicant,
              mode: 'insensitive'
            }
          }
        }
      };
    }

    // Inventor filter
    if (inventor) {
      where.parties = {
        some: {
          role: 'inventor',
          party: {
            name: {
              contains: inventor,
              mode: 'insensitive'
            }
          }
        }
      };
    }

    // IPC filter
    if (ipc) {
      where.ipcs = {
        some: {
          ipc: {
            code: {
              startsWith: ipc.toUpperCase()
            }
          }
        }
      };
    }

    // FI filter
    if (fi) {
      where.fis = {
        some: {
          fi: {
            OR: [
              { themeCode: fi },
              { fiCode: { contains: fi } }
            ]
          }
        }
      };
    }

    // F-term filter
    if (fterm) {
      where.fterms = {
        some: {
          fterm: {
            OR: [
              { themeCode: fterm },
              { term: { contains: fterm } }
            ]
          }
        }
      };
    }

    // Date range filter
    if (yearFrom || yearTo) {
      where.filingDate = {};
      if (yearFrom) {
        where.filingDate.gte = new Date(`${yearFrom}-01-01`);
      }
      if (yearTo) {
        where.filingDate.lte = new Date(`${yearTo}-12-31`);
      }
    }

    // Status filter
    if (status) {
      where.status = status;
    }

    // Legal event filter
    if (eventCode) {
      where.legalEvents = {
        some: {
          eventCode
        }
      };
    }

    // Keyword search (simple title search for MVP, will use PGroonga later)
    if (q) {
      where.OR = [
        {
          titleJa: {
            contains: q,
            mode: 'insensitive'
          }
        },
        {
          titleEn: {
            contains: q,
            mode: 'insensitive'
          }
        }
      ];
    }

    // Execute search
    const [items, total] = await Promise.all([
      prisma.patentApplication.findMany({
        where,
        skip,
        take: limitNum,
        include: {
          publications: {
            select: {
              pubNumber: true,
              pubDate: true,
              kind: true
            }
          },
          parties: {
            where: { role: 'applicant' },
            include: {
              party: {
                select: {
                  name: true,
                  nameEn: true
                }
              }
            },
            take: 3
          },
          ipcs: {
            include: {
              ipc: {
                select: {
                  code: true
                }
              }
            },
            where: { isMain: true },
            take: 1
          }
        },
        orderBy: {
          filingDate: 'desc'
        }
      }),
      prisma.patentApplication.count({ where })
    ]);

    // Format response
    const results = items.map(item => ({
      id: item.id,
      appNumber: item.appNumber,
      filingDate: item.filingDate,
      status: item.status,
      titleJa: item.titleJa,
      titleEn: item.titleEn,
      publications: item.publications,
      applicants: item.parties.map(p => p.party.name),
      mainIpc: item.ipcs[0]?.ipc.code || null
    }));

    res.json({
      items: results,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get application details
app.get('/api/applications/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const application = await prisma.patentApplication.findUnique({
      where: { id },
      include: {
        publications: true,
        parties: {
          include: {
            party: true
          }
        },
        ipcs: {
          include: {
            ipc: true
          }
        },
        fis: {
          include: {
            fi: true
          }
        },
        fterms: {
          include: {
            fterm: true
          }
        },
        citations: {
          orderBy: {
            id: 'asc'
          }
        },
        legalEvents: {
          orderBy: {
            eventDate: 'asc'
          }
        },
        trialCases: true
      }
    });

    if (!application) {
      return res.status(404).json({
        error: 'Application not found'
      });
    }

    res.json(application);
  } catch (error) {
    console.error('Get application error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get statistics
app.get('/api/stats', async (req, res) => {
  try {
    const [
      totalApplications,
      totalParties,
      totalIPCs,
      recentApplications
    ] = await Promise.all([
      prisma.patentApplication.count(),
      prisma.party.count(),
      prisma.iPC.count(),
      prisma.patentApplication.count({
        where: {
          filingDate: {
            gte: new Date(new Date().setFullYear(new Date().getFullYear() - 1))
          }
        }
      })
    ]);

    res.json({
      totalApplications,
      totalParties,
      totalIPCs,
      recentApplications,
      lastUpdated: new Date().toISOString()
    });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Search suggestions (for autocomplete)
app.get('/api/suggest', async (req, res) => {
  try {
    const { type, q } = req.query as { type: string; q: string };

    if (!type || !q) {
      return res.status(400).json({
        error: 'Missing required parameters: type and q'
      });
    }

    let suggestions: string[] = [];

    switch (type) {
      case 'applicant':
        const parties = await prisma.party.findMany({
          where: {
            name: {
              contains: q,
              mode: 'insensitive'
            }
          },
          select: {
            name: true
          },
          distinct: ['name'],
          take: 10
        });
        suggestions = parties.map(p => p.name);
        break;

      case 'ipc':
        const ipcs = await prisma.iPC.findMany({
          where: {
            code: {
              startsWith: q.toUpperCase()
            }
          },
          select: {
            code: true
          },
          take: 10
        });
        suggestions = ipcs.map(i => i.code);
        break;

      default:
        return res.status(400).json({
          error: 'Invalid suggestion type'
        });
    }

    res.json({ suggestions });
  } catch (error) {
    console.error('Suggest error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`✨ API server running on http://localhost:${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
});