# Senbet Timhirt Bet Management System

**ሰንበት ትምህርት ቤት — requirements document, version 2 (cleaned and researched)**

Written 2026-12-24. It replaces the rough draft (the Google Doc "ሰንበት ትምህርት ቤት").
Years marked **E.C.** are in the Ethiopian calendar.

How to read this document:

- **[CONFIRMED]** means a church source says it (sources are listed in section 12).
- **[LOCAL]** means it comes from the written rules of one or two Sunday schools. Other parishes may differ, so the system must let each school set it.
- **[DECIDE]** means nobody could confirm it. The Sunday school committee must answer it (all such questions are collected in section 11).

---

## 1. What a Senbet Timhirt Bet is

A Senbet Timhirt Bet (Sunday school) is the place in a parish church where children and
youth, boys and girls together, learn the faith (dogma), the order (kenona, sir'at) and the
tradition of the Ethiopian Orthodox Tewahedo Church. They meet on Sundays, on feast days and
at other suitable times. They also serve the church with hymns, teaching, arts and charity.

It is not a separate organisation. It is one work unit of the parish. **[CONFIRMED]**

### 1.1 Where it sits in the church

| Level | Body | What it does for the Sunday school |
|---|---|---|
| Parish | Parish council (ሰበካ መንፈሳዊ ጉባኤ) and the church administrator (አስተዳዳሪ) | Founds the Sunday school, supervises it, runs its elections, keeps its money in the parish treasury |
| Parish | **The Sunday school itself** | Teaches, serves, keeps its members |
| Woreda / sub-city | Woreda church office (ወረዳ ቤተ ክህነት) | Has a Sunday Schools Union assembly |
| Diocese | Diocese (ሀገረ ስብከት) | Approves teachers, gives the grade 4, 8 and 10 exams |
| National | Sunday Schools Department (የሰንበት ትምህርት ቤቶች ማደራጃ መምሪያ) of the Patriarchate, with the Sunday Schools Union (የሰንበት ት/ቤቶች አንድነት) | Writes the national bylaws and the national curriculum, gives the grade 12 exam |

The governing law is **Qale Awadi (ቃለ ዓዋዲ)**, the church's parish-council regulation. Its
article 21 is about Sunday schools. On top of it there is a national Sunday school bylaw
(ሀገራዊ ሕገ ደንብ), and most schools also have their own inner rules (ውስጠ ደንብ).

### 1.2 Short history (E.C.)

- 1936–1940: youth groups begin at Holy Trinity Cathedral in Addis Ababa; the "ተምሮ ማስተማር" Sunday school is founded in 1939.
- 1953: Patriarch Abune Basilios directs that every parish should have one.
- 1965: a youth affairs department is set up at the Patriarchate.
- 1970: the revised Qale Awadi gives them legal standing.
- 1974: the Holy Synod gives the name "Senbet Timhirt Bet"; the department becomes the Sunday Schools Department.
- 2011: the Holy Synod decides on one national curriculum; it is now being rolled out in more than 40 dioceses.

---

## 2. What the draft got wrong

The draft was a good start, but these points did not match the real church. They are fixed in
this version.

| The draft said | What is true | Status |
|---|---|---|
| Education is **grades 1–8** | The national curriculum is **pre-school (ages 4–6, two classes ሀ and ለ) plus grades 1–12** | CONFIRMED |
| One final exam per grade, "common across Sunday schools", pass mark **60%** | Common exams are at **grade 4, 8 and 10 (diocese level)** and **grade 12 (national)**. Other grades are examined by the school. No source gives a pass mark | CONFIRMED / pass mark DECIDE |
| Umbrella body is the "EOTC Sunday School Association (ማህበር)" | It is the **Sunday Schools Department (ማደራጃ መምሪያ)** and the **Union (አንድነት)** | CONFIRMED |
| Departments are "Youth Club (የልጆች ክለብ)", "Grace Track (የጸጋ ትምህርት)", "Scholars (ሊቃውንት)", "Mahiber committee" | These do not exist. The real service departments are in section 4 | CONFIRMED wrong |
| The head is "ሊቀ መምህር" | The head is the **chairperson (ሰብሳቢ / ሊቀመንበር)** of an elected executive committee | CONFIRMED |
| Reports go to "Kebele/Parish level" | Reports go to the **parish council** (kebele is a government unit) | CONFIRMED |
| Age groups 7–12, 13–18, 19–30, 31+ | Qale Awadi (2009 E.C. revision) says members are aged **4 to 35**. Older editions and some schools say 7–30. Schools group people as children (ሕፃናት), youth (ወጣቶች) and sometimes adults (ጎልማሶች); the exact age lines are each school's choice | CONFIRMED range / groups LOCAL |
| Membership is approved **fully automatically, no person involved** | In real bylaws a person becomes a member after finishing the **first course (ቀዳማይ ተከታታይ ትምህርት)** and filling the form, and the **executive committee decides**. So: the system checks and proposes, a person confirms | LOCAL, recommended |
| Everyone has a 6-month probation | One bylaw has: first course then membership; **6 months** of watched attendance only for someone who cannot take the course; **3 months** for someone who served in another Sunday school. So the length must be a setting | LOCAL |
| Milestone "first communion date" | In this church a child receives Holy Communion at baptism, so this is not a separate milestone. Useful church facts are: baptism name (የክርስትና ስም), confessor father (የንስሐ አባት), deacon or not | Church practice |
| Certificates come from "the Synod" | The grade 12 exam is national, but no source says who signs the certificate | DECIDE |
| Money: "financial system out of scope" | Every member pays a **monthly contribution (ወርኃዊ መዋጮ)** and all Sunday school money is kept in the parish treasury. Recording contributions is a core need | CONFIRMED |

---

## 3. Membership

### 3.1 Who can be a member **[LOCAL, from written bylaws]**

- A follower of the Ethiopian Orthodox Tewahedo Church.
- Within the age range (Qale Awadi: 4 to 35).
- Accepts the bylaws.
- Has finished the first course and filled the membership form.
- Has a confessor father.
- Clergy and deacons of the same parish may join at any time.

### 3.2 Member life cycle (corrected)

```
Visitor
  -> Applicant            (fills the form, online or at the church)
  -> Learner              (takes the first course; attendance is taken)
  -> proposed by the system when the rules are met
  -> Member               (confirmed by Member Affairs / the executive)
  -> At risk              (missed several weeks; a follow-up case opens)
  -> back to Member, or Inactive after follow-up fails
  -> Left / Transferred   (gets a transfer letter, መሸኛ) / Removed
```

Rules, each one a setting of the school:

| Rule | Starting value | Source |
|---|---|---|
| Weeks absent in a row before a report | 3 | LOCAL |
| More weeks absent before Member Affairs takes the case | 4 | LOCAL |
| Learning period before membership | until the first course ends (or 6 months of attendance) | LOCAL |
| Lowest attendance to be proposed as member | 75% | from the draft, DECIDE |
| Days with no attendance before "Inactive" | 120, and at least 3 follow-up tries | from the draft, DECIDE |

A member record is **never deleted**. It only changes status.

### 3.3 Member duties and rights **[LOCAL]**

Duties: attend the weekly programme and the prayer programme, sign the attendance register,
pay the monthly contribution, serve where assigned, have a confessor, give written notice
before leaving. Rights: speak and vote in the general assembly, be elected when eligible,
get a transfer letter when moving, be supported in joy and sorrow (wedding, funeral).

### 3.4 Member care ("No member should be forgotten")

This part of the draft is good and matches the real **Member Affairs department (አባላት ጉዳይ ክፍል)**,
whose listed work is: membership forms, attendance checking, follow-up, counselling.

- When a member becomes "at risk" the system opens a **follow-up case** and gives it to a Member Affairs servant.
- The servant records each try: phone call, home visit, talk at church, counselling, family talk, referral to the confessor or priest.
- The servant records the reason: school, work, moved, family, health, money, spiritual struggle, unknown.
- The case ends as Returned or Inactive.
- Follow-up notes are private: only Member Affairs and the chairperson can read them.

### 3.5 What the form collects

Full name, baptism name, sex, date of birth, photo, phone, address, school or work, parent or
guardian name and phone (required under 18), emergency contact, confessor father, deacon or
not, date joined, previous Sunday school (if any), current grade.

---

## 4. Leadership and service departments

### 4.1 Leadership **[CONFIRMED by Qale Awadi unless marked]**

- **General assembly (ጠቅላላ ጉባኤ)**: all members.
- **Executive committee (ሥራ አመራር)**: 7 to 12 people [LOCAL]: chairperson, vice chairperson, secretary, treasurer, auditor, department heads, and a representative to the parish council.
- Elected by the members; the parish council's election committee runs the vote.
- Leaders are at least 18 years old (one school asks 20 and four years of membership).
- Term: **3 years**, and one more term at most.
- The system should record each term (who held which post, from when to when) and keep the history.

### 4.2 Service departments (ክፍላት)

Every school has a slightly different list, so departments are **data, not code**: the
administrator can add, rename and close them. A new school starts with this list.

| Department | Amharic | Main work |
|---|---|---|
| Education | ትምህርት ክፍል | Classes, teachers, lesson plans, exams, quizzes |
| Hymn | መዝሙር ክፍል | Hymn practice, approved hymns, instruments, feast-day service |
| Arts | ኪነ ጥበብ / ሥነ ጥበብ ክፍል | Drama, poems, literature; checks works before they are shown |
| Member Affairs | አባላት ጉዳይ ክፍል | Forms, attendance check, follow-up, counselling |
| Children | ሕፃናት ክፍል | The children's programme (its own hymn, lesson and attendance) |
| Communication | መረጃና ግንኙነት ክፍል | Welcomes newcomers, announcements, links with other schools, trips |
| Programme | መርሐ ግብር ክፍል | Weekly programme order, hall use, monthly assembly |
| Development | ልማት ክፍል | Income projects, maintenance |
| Charity | በጎ አድራጎት / ተራድኦ ክፍል | Help for members and others, tutorial classes |
| Accounts and Property | ሂሳብና ንብረት ክፍል | Monthly contributions, receipts, expenses, property list |
| Audit | ኦዲትና ኢንስፔክሽን | Checks accounts and work |
| Library | ቤተ መጻሕፍት | Required by Qale Awadi art. 21: books and teaching materials |
| Audio-visual | ኦዲዮ ቪዥዋል | Recording, sound (some schools) |

A member may serve in one or more departments. Each department has a head and members.

---

## 5. Education

### 5.1 Structure **[CONFIRMED]**

- **Pre-school (ቅድመ መደበኛ)**: ages 4–6, two classes (ሀ, ለ), 4 course books.
- **Grades 1 to 12**, following the national unified curriculum (ወጥ ሥርዓተ ትምህርት). The books are produced in three blocks: grades 1–4 (27 books), 5–8 (28 books), 9–12 (26 books).
- Books are in Amharic; translation to Afaan Oromo, Tigrinya and English is under way.

### 5.2 Subject areas **[CONFIRMED for grades 1–2; the same areas continue upward]**

| Subject area | Amharic |
|---|---|
| Basic faith (dogma) | መሠረተ ሃይማኖት |
| Holy scripture study | የቅዱሳት መጻሕፍት ጥናት |
| Christian ethics | ክርስቲያናዊ ሥነ ምግባር |
| Church order | ሥርዓተ ቤተ ክርስቲያን |
| Church history (from grade 2) | የቤተ ክርስቲያን ታሪክ |
| Language (Ge'ez) | ግእዝ |
| Chant and hymn | ዜማና መዝሙር |
| Arts and life skills | ሥነ ጥበብ / የሕይወት ክህሎት |

Subjects and books per grade are **data**: the Education department enters them, because the
national list is still being completed.

### 5.3 Schools that have not started the national curriculum **[LOCAL]**

Many schools still teach the older step courses: **ቀዳማይ, ካልዓይ, ሣልሳይ, ራብዓይ** (first to
fourth course). So a "level" in the system is a named step that the school defines. A school
can use "Grade 1…12", or "ቀዳማይ…ራብዓይ", or both during the change.

### 5.4 Year, exams, promotion

- The Department publishes a yearly calendar (start, end, exam dates, semester reports). The school enters the dates for each academic year.
- Exams: school exams in every grade; **diocese exam at grades 4, 8 and 10; national exam at grade 12**. **[CONFIRMED]**
- A student is in **one grade at a time**. Passing moves the student up; failing repeats the grade; every try is kept in the record.
- Pass mark: a setting (the draft said 60%). **[DECIDE]**
- How a late starter (for example an adult who never attended) is placed: **[DECIDE]**.
- Certificate: the system stores number, date and issuer. Who issues it: **[DECIDE]**.

### 5.5 Teaching records

- Teachers are assigned to a grade and subject for a year (the diocese approves teachers).
- Each lesson: date, topic, teacher, materials (PDF, audio, video, link), status planned / taught / skipped.
- Attendance per lesson: present, late, excused, absent.
- Marks: quiz, assignment, oral test, exam.

---

## 6. Hymn and choir (መዝሙር ክፍል)

- **Hymn library**: title, category, words, audio, zema recording, PDF, source. Only hymns approved by the department are published.
- Categories: weekly, feast (Meskel, Gena, Timket, Hosanna, Fasika, saints' days…), special events.
- **Service plan**: the hymn leader picks the hymns for a coming Sunday or feast and releases them, so members study at home before practice.
- **Practice sessions**: date, time, place, hymns, leader, and attendance.
- **History**: which hymns were sung at which event, and who took part.

Sheet music is not used for church zema, so that field of the draft is dropped.

---

## 7. Programmes, events, communication, library, money

### 7.1 Regular programmes **[LOCAL]**

| Programme | Typical time |
|---|---|
| Main Sunday programme (youth and adults) | Sunday |
| Children's programme | Saturday (some schools: Sunday) |
| Prayer programme | Wednesday |
| Hymn practice | set by the Hymn department |
| Monthly assembly | once a month |
| Annual day of the Sunday school | once a year, with quiz prizes and graduation |

Days and times are settings. Attendance can be taken for each.

### 7.2 Events

Feast-day service, trips to monasteries, conferences, trainings, the annual day. Each has a
date, place, owner department, tasks, and attendance. Rule from Qale Awadi: an **overnight
programme needs written permission from the parish council**; the system asks for the
permission reference before such an event can be published.

### 7.3 Communication

- Announcements: public (shown on the website) or members only; to everyone, one grade, one department, or chosen people.
- Channels at the start: website, in-app notice, email. Telegram and SMS later (SMS costs money).
- Publish date and end date; old ones move to the archive.

### 7.4 Library

Books and files with category, search and download; a simple lending record for paper books.

### 7.5 Money

- Monthly contribution per member: amount (a setting), month, paid or not, receipt number.
- Other income and expenses, each with a receipt.
- All money belongs to the parish treasury; the system only records and reports.
- Monthly and yearly money report for the parish council and the audit.

---

## 8. Roles in the system

| Role | Can do |
|---|---|
| Visitor | Read the public pages, apply |
| Learner / Member | Own profile, own attendance and marks, materials, hymns, announcements, own contribution record |
| Parent or guardian (later) | See their child's attendance and marks |
| Teacher | Lessons, attendance and marks for their own classes |
| Education head | Grades, subjects, teachers, calendar, exams, promotion |
| Hymn leader | Hymn library, service plans, practice attendance |
| Member Affairs servant | Applications, membership confirmation, follow-up cases |
| Department head | Their department's members, tasks, events, report |
| Event organiser | Create events and take attendance for their own events |
| Communication officer | Announcements |
| Treasurer | Contributions, income, expenses |
| Auditor | Read-only on money and reports |
| Chairperson / Secretary | Everything in the school; reports for the parish council |
| Parish council viewer | Read-only reports |
| System administrator | Users, roles, settings |

Rules kept from Finot (already built and tested there):

- Nobody, not even the administrator, takes attendance for something that has not started yet.
- An event organiser takes attendance only for the events they created.
- The server decides what a role may do; the screens only hide what is not allowed.

---

## 9. Other requirements

- **Languages**: Amharic and English from the start; Afaan Oromo ready to add. Dates shown in the Ethiopian calendar, times in Ethiopian time.
- **Phones first**: most users have an Android phone and a weak connection. Pages must be light.
- **Children's data**: a child's record is visible only to their teacher, Member Affairs, and leadership; never on a public page. A guardian's contact is required under 18.
- **Cost**: free hosting tiers at the start.
- **History**: no member, mark, attendance or case record is deleted; changes are logged.
- **One school first**: the system is built for one Sunday school. Many schools in one system is a later step, but every table should carry the school it belongs to, so that step stays possible.
- **Reports**: members by grade, sex, age group and status; attendance per class and month; at-risk list; exam results and pass rates; department activity; contributions; yearly report for the parish council. Export to Excel and PDF.

---

## 10. What Senbet takes from Finot

Finot (the Gibi Gubae system) already has most of the machinery. This table says what is
kept, what changes, and what is new.

| Finot part | In Senbet | Change |
|---|---|---|
| Sign-up, sign-in, profile, roles, sub-admins | Members, roles | Add baptism name, guardian, confessor; new role list |
| Departments (university departments) and batch year | Grades and levels | Different meaning: a learning level, not a university field |
| Courses, course days, class attendance, attendance report | Subjects, lessons, lesson attendance | Add late / excused; add marks, exams, promotion |
| Events and event attendance (QR scan) | Events and programme attendance | Add the overnight-permission rule |
| Service groups and their members, group info, choices | Service departments (ክፍላት) | Rename; a member can be in several |
| Materials / resources library | Library and lesson materials | Add hymn library with audio |
| Questions and answers | Questions to teachers | Keep |
| Messages | Announcements | Add public / members, audience, end date |
| Donations (Chapa) | Monthly contribution record | Start as a record only, no online payment |
| Excel exports, overview, analytics | Reports | New report list |
| Academic year | Academic year | Keep |
| Families (father / mother mentoring groups) | **Not used** | Removed, unless the committee wants small care groups |
| Payment slips, year choice (1–5), slip deadline | **Not used** | Removed |
| — | Member life cycle and follow-up cases | **New** |
| — | Exams, marks, promotion, repeat | **New** |
| — | Hymn service plans and practice | **New** |
| — | Leadership terms and elections record | **New** |
| — | Contributions and simple accounts | **New** |

### Build order

1. Members, roles, grades, departments (the base).
2. Lessons and attendance; events and attendance.
3. Member life cycle and follow-up cases.
4. Marks, exams, promotion.
5. Hymn library and service plans; library.
6. Announcements; contributions; reports.
7. Later: parent view, Telegram/SMS, many schools, offline attendance.

---

## 11. Questions for the Sunday school committee

1. Which Sunday school (parish) is the first user, and about how many members does it have?
2. Does it already teach the national grade 1–12 curriculum, the older ቀዳማይ–ራብዓይ courses, or both?
3. Its real list of departments (ክፍላት) and its age groups.
4. Its membership rule: how long is the learning period, and who confirms a new member?
5. After how many absences should someone be followed up, and when is a member counted as inactive?
6. The pass mark, and how a late starter is placed in a grade.
7. Who issues certificates, and at which grades.
8. The monthly contribution amount, and whether children pay.
9. The weekly programme days and times.
10. Should parents see their child's record in the first version?

---

## 12. Sources

- Holy Trinity Cathedral, "What does Qale Awadi say about Sunday school organisation?" (quotes the 2009 E.C. revision, art. 11, 13, 16, 17, 21): https://eotc-htc.org/a/950/
- Addis Ababa Diocese, Sunday school history: https://eotcaa.org/a/ሰንበት-ት-ቤት-ታሪክ/
- Sunday Schools Union (national), home, structure, curriculum, projects, grade 12 exam notice, pre-school notice: https://eotc-gssu.org/a/
- Mahibere Kidusan, "The role of Sunday schools in the church's apostolic mission" (2011 E.C. Synod decision, exam levels): https://eotcmk.org/a/
- Anqetse Tewahedo Sunday school (departments, courses): http://anketsetewahdo.blogspot.com/p/blog-page_1813.html
- Anqetse Birhan Sunday school, rules and regulations (membership, departments, duties): http://sturaless.blogspot.com/p/blog-page_3.html

What could not be found in any source: the pass mark, promotion rules, who issues
certificates, ages per grade, the contribution amount, and the exact reporting lines between
the parish Sunday school and the woreda and diocese Unions (those charts are pictures).
