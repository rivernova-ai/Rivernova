// Bundled sample files. All students are fictional. Written against SAMPLE_AS_OF (rules.json).

/** SIS export. */
export const SAMPLE_FILENAME = 'sample-sis-export.csv';

export const SAMPLE_CSV = `student_id,name,major,target_campus,target_type,target_adt,cum_gpa,cc_units_completed,units_in_progress,calgetc_areas_complete,major_prep_complete,courses_in_progress,courses_failed_withdrawn,applied_csu,applied_uc,tag_filed,last_contact,email,first_time_freshman,tsp_signed_up,tsp_workshop
S001,Maya Torres,Psychology,UC Davis,UC,,3.4,48,12,"1A;1B;1C;2;3A;4;5",N,"PSYC 1",,N,N,N,2026-10-02,maya.torres@example.com,N,,
S002,Kevin Nguyen,Computer Science,SJSU,CSU,AS-T CS (hypothetical),2.9,52,9,"1A;1B;2;3A;4",N,"MATH 1B;CIS 22B","MATH 1B:W",Y,N,N,2026-09-18,kevin.nguyen@example.com,N,,
S003,Aisha Rahman,Business,CSU East Bay,CSU,AA-T Business Admin,3.1,58,6,"1A;1B;1C;2;3A;3B;4;5;6",Y,"ACCT 1B",,N,N,N,2026-10-20,aisha.rahman@example.com,N,,
S004,Diego Alvarez,Biology,UC Santa Cruz,UC,,3.2,55,10,"1A;1B;2;3A;3B;4;5",N,"BIO 6A","CHEM 1B:F",N,Y,Y,2026-10-11,diego.alvarez@example.com,N,,
S005,Priya Shah,Economics,UC Berkeley,UC,,3.7,0,12,"1A;1B;1C;2;3A;3B;4",N,"ECON 1;MATH 1A",,N,Y,N,2026-11-03,priya.shah@example.com,N,,
S006,Marcus Lee,Kinesiology,SF State,CSU,AS-T Kinesiology,3.0,60,6,"1A;1B;1C;2;3A;3B;4;5;6",Y,"KIN 1",,N,N,N,2026-11-08,marcus.lee@example.com,N,,
S007,Sofia Morales,Sociology,CSU East Bay,CSU,AA-T Sociology,2.8,50,12,"1A;1B;2;3A;4",N,"SOC 1;ART 20 (not on ADT list)",,Y,N,N,2026-11-12,sofia.morales@example.com,N,,
S008,Ethan Park,Engineering,Cal Poly SLO,CSU,,3.6,60,6,"1A;1B;2;5",Y,"ENGR 1",,Y,N,N,2026-12-01,ethan.park@example.com,N,,
S009,Lina Haddad,Nursing,SJSU,CSU,,3.5,62,6,"1A;1B;1C;2;3A;3B;4;5;6",Y,"BIO 3",,Y,N,N,2026-12-03,lina.haddad@example.com,N,,
S010,Omar Farouk,Political Science,UCLA,UC,,3.8,60,6,"1A;1B;1C;2;3A;3B;4;5;6",Y,"POLI 1",,N,Y,N,2026-11-30,omar.farouk@example.com,N,,
S011,Jordan Ellis,Computer Engineering,SJSU,CSU,,,0,12,,,,,,,,2026-09-05,jordan.ellis@example.com,Y,N,N
S012,Mia Chen,Business,CSU East Bay,CSU,,,0,13,,,,,,,,2026-11-20,mia.chen@example.com,Y,N,Y
S013,Noah Patel,Biology,SF State,CSU,,,0,6,,,,,,,,2026-12-01,noah.patel@example.com,Y,N,N
S014,Isabella Garcia,Psychology,SJSU,CSU,,,0,14,,,,,,,,2026-12-05,isabella.garcia@example.com,Y,Y,Y
S015,Liam Wong,Undeclared,,,,,0,3,,,,,,,,,liam.wong@example.com,Y,,
`;

/**
 * CSU Transfer Planner "Community College Standard CSV Export - TSP": the exact Liaison columns.
 * Joins the SIS sample by email (Isabella, Noah, Lina, Marcus) and by CCID (Mia uses a personal
 * email). Grace is in the Planner but not in the SIS export.
 */
export const SAMPLE_PLANNER_FILENAME = 'sample-csu-planner.csv';

export const SAMPLE_PLANNER_CSV = `First Name,Last Name,Email Address,Date of Birth,CCID,Expected Transfer Date,CSU University,TSP Program,TSP Enrollment Date,Current TSP Status,Primary Community College,Expected CC Start
Isabella,Garcia,isabella.garcia@example.com,06/17/2008,,Fall 2028,San José State University,Psychology,09/10/2026,Active,Example Community College,Fall 2026
Mia,Chen,mia.chen.personal@example.com,02/27/2008,S012,Fall 2028,California State University East Bay,Business Administration,09/22/2026,Active,Example Community College,Fall 2026
Noah,Patel,noah.patel@example.com,08/09/2008,,Fall 2028,San Francisco State University,Biology,09/05/2026,Withdrawn,Example Community College,Fall 2026
Grace,Okafor,grace.okafor@example.com,04/21/2008,,Fall 2028,San José State University,Animation,10/14/2026,Active,Example Community College,Fall 2026
Lina,Haddad,lina.haddad@example.com,01/15/2006,,Fall 2027,San José State University,Nursing,10/01/2024,Active,Example Community College,Fall 2024
Marcus,Lee,marcus.lee@example.com,12/19/2005,,Fall 2027,San Francisco State University,Kinesiology,09/03/2024,Active,Example Community College,Fall 2024
`;
