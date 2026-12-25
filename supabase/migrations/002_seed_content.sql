-- Starter content migrated from the repository's SQL seed files.
-- Run once after 001_initial_schema.sql. These are demonstration listings.

insert into public.projects(slug,title,organisation,state,lga,lat,lng,types,sdgs,volunteers,rating,benefits,image,featured,description,status) values
('p001','Urban Tree Planting','Green Ondo Network','Ondo','Akure South',7.2571,5.2058,array['volunteer'],array[13,15,11]::smallint[],142,3.9,'Certificate of participation','/projects/tree-planting.png',true,'Community tree-planting drives across Akure to restore green cover.','approved'),
('p002','Solar Micro-Grid for Rural Schools','SolarAfrica Initiative','Ondo','Owo',7.1944,5.5833,array['project','internship'],array[7,4,1]::smallint[],38,4.4,'Technical mentorship + stipend','/projects/solar-grid.jpeg',true,'Installing solar micro-grids to power rural school classrooms.','approved'),
('p003','Ocean Plastic Cleanup Drive','Clean Gutters Nigeria','Ondo','Akure South',7.25,5.195,array['volunteer'],array[14,12,13]::smallint[],289,5,'Free branded gear','/projects/ocean-cleanup.png',true,'Coastal and waterway cleanup exercises near FUTA South.','approved'),
('p004','Youth Climate Advocacy Training','African Climate Foundation','Ondo','Akure South',7.265,5.21,array['training'],array[13,4,16]::smallint[],67,4.7,'Certification + networking','/projects/climate-training.png',false,'Advocacy and public-speaking training for young climate leaders.','approved'),
('p005','Community Food Garden Network','Urban Food Co-op Ondo','Ondo','Owo',7.2,5.59,array['volunteer'],array[2,3,11]::smallint[],204,4.2,'Take-home produce','/projects/community-garden.jpeg',false,null,'approved'),
('p006','Women in Clean Energy','PowerHer Foundation','Ondo','Akure North',7.32,5.23,array['fellowship'],array[5,7,8]::smallint[],91,3.3,'12-month paid fellowship','/projects/clean-energy.jpeg',false,'Fellowship placing women in clean-energy technical roles.','approved'),
('p007','Lagos Lagoon Restoration Project','Blue Water Collective','Lagos','Eti-Osa',6.45,3.47,array['volunteer','internship'],array[14,15,6]::smallint[],312,4.6,'Transport stipend','/projects/lagos-lagoon.jpeg',true,'Mangrove replanting and water-quality monitoring in the lagoon.','approved'),
('p008','Tech for Good Internship','Impact Builders Lab','Lagos','Yaba',6.5095,3.3711,array['internship'],array[8,9,17]::smallint[],54,4.5,'₦120k/month stipend','/projects/tech-intenship.jpeg',true,'Building digital tools for NGOs and social enterprises.','approved'),
('p009','Abuja Clean Water Initiative','Clean Water Collective','FCT','Municipal Area Council',9.0765,7.3986,array['volunteer','grant'],array[3,6,12]::smallint[],178,4.1,'Grant funding available','/projects/abuja-water.jpeg',true,'Borehole installation and water-safety education in Abuja communities.','approved'),
('p010','Kano Youth Solar Jobs','SolarAfrica Initiative','Kano','Nassarawa',12.0022,8.592,array['job'],array[7,8,1]::smallint[],22,4,'Full-time employment','/projects/kano-solar.jpeg',false,'Solar panel installation and maintenance jobs for local youth.','approved'),
('p011','Rivers State Mangrove Watch','Green Futures Africa','Rivers','Port Harcourt',4.8156,7.0498,array['volunteer'],array[13,14,15]::smallint[],96,4.3,'Field gear provided','/projects/rivers-mangrove.jpeg',true,'Monitoring and replanting mangrove ecosystems along the Niger Delta.','approved'),
('p012','Enugu Girls in STEM Fellowship','Youth SDG Hub','Enugu','Enugu East',6.4413,7.4986,array['fellowship'],array[4,5,9]::smallint[],41,4.8,'Laptop + mentorship','/projects/clean-energy.jpeg',false,'STEM mentorship fellowship for secondary school girls.','approved'),
('p013','Career Talk: Kogi Students','NearImpact Nigeria','Kogi','Okehi',7.5971,6.1587,array['training'],array[4,8,17]::smallint[],18,4.5,'Free to attend + career guidance','/projects/climate-training.png',true,'A career talk for students in Kogi State, with professionals sharing real career paths and practical next steps.','approved'),
('p014','Lokoja Confluence Cleanup','Confluence Clean Rivers','Kogi','Lokoja',7.7969,6.7433,array['volunteer'],array[6,14,11]::smallint[],64,4.2,'Free branded gear','/projects/ocean-cleanup.png',false,'Riverbank and waterway cleanups where the Niger and Benue meet.','approved'),
('p015','Kogi Youth Tree Planting','Kogi Green Volunteers','Kogi','Okene',7.5517,6.2364,array['volunteer'],array[13,15]::smallint[],87,4.4,'Certificate of participation','/projects/tree-planting.png',false,'Community tree-planting drives to restore green cover around Okene.','approved'),
('p016','Rural School Digital Skills','Kogi Digital Skills Hub','Kogi','Ajaokuta',7.5536,6.6567,array['training'],array[4,9]::smallint[],32,4.3,'Certification','/projects/tech-intenship.jpeg',false,'Basic computer and digital skills training for rural secondary school students.','approved'),
('p017','Girls Mentorship Circle','Dekina Girls Network','Kogi','Dekina',7.69,7.03,array['volunteer'],array[5,4]::smallint[],41,4.6,'Mentorship','/projects/stem-girls.jpeg',false,'Monthly mentorship sessions connecting teenage girls with women professionals.','approved'),
('p018','Youth Agribusiness Internship','Kabba Farms Collective','Kogi','Kabba/Bunu',7.8333,6.0667,array['internship'],array[2,8]::smallint[],19,4.1,'Monthly stipend','/projects/community-garden.jpeg',false,'Hands-on internship in modern farming and farm business skills for young people.','approved')
on conflict(slug) do nothing;

insert into public.opportunities(title,type,location,state,sdgs,reward,closes_on,description,status) values
('Climate Fellowship ''26','fellowship','Africa',null,array[13,17]::smallint[],'$500 Grant',current_date + 45,'A fellowship for young people building climate solutions in their communities.','approved'),
('Young SDG Leaders Program','fellowship','Africa',null,array[17,4]::smallint[],'12 Months',null,'A 12-month leadership programme connecting young people to SDG-focused work.','approved'),
('Global Leaders Fellowship','fellowship','Abuja','FCT',array[16,17]::smallint[],'$1,200 Stipend',current_date + 60,'A stipend-backed fellowship for emerging leaders in governance and development.','approved'),
('Women in Tech Fellowship','fellowship','Lagos','Lagos',array[5,9]::smallint[],'₦300k Stipend',current_date + 90,'Supports women building careers in technology for social good.','approved'),
('Youth Impact Fund','grant','Nigeria',null,array[8,4]::smallint[],'$14,000 Funding',current_date + 30,'Funding for youth-led projects with measurable community impact.','approved'),
('Community Innovation Challenge','grant','Nigeria',null,array[11,9]::smallint[],'₦1.7M Fund',current_date + 40,'A challenge fund for practical ideas that improve life in local communities.','approved'),
('Clean Water Access Grant','grant','Ondo','Ondo',array[6]::smallint[],'₦2.3M Fund',current_date + 75,'Grants for boreholes, filtration and water-safety education.','approved'),
('Renewable Energy Grant','grant','Kano','Kano',array[7]::smallint[],'$8,000 Funding',current_date + 120,'Funding for small renewable-energy projects serving schools and clinics.','approved'),
('SDGs Research Intern','internship','Lagos','Lagos',array[17]::smallint[],'₦150k / month',null,'Support research mapping local projects to the Sustainable Development Goals.','approved'),
('Climate Data Intern','internship','Abuja','FCT',array[13]::smallint[],'₦120k / month',null,'Collect, clean and visualise climate data for partner organisations.','approved'),
('Environmental Policy Intern','internship','Port Harcourt','Rivers',array[13,16]::smallint[],'₦100k / month',current_date + 50,'Assist with environmental policy briefs and stakeholder engagement.','approved'),
('Green Design Intern','internship','Enugu','Enugu',array[11,12]::smallint[],'₦130k / month',current_date + 65,'Design sustainable products and materials with a small impact team.','approved'),
('Program Coordinator','job','Abuja','FCT',array[17]::smallint[],'Full-time',current_date + 25,'Coordinate programme delivery, partners and reporting.','approved'),
('Field Operations Manager','job','Akure','Ondo',array[11]::smallint[],'Full-time',current_date + 55,'Lead field teams delivering community projects across the state.','approved'),
('Communications Officer','job','Lagos','Lagos',array[17]::smallint[],'Full-time',current_date + 70,'Tell the stories of impact projects across web, social and print.','approved');

insert into public.impactmaker_profiles(slug,full_name,sdg,status) values
('favour-adeyemi','Favour Adeyemi',5,'approved'),
('chidera-james-edeh','Chidera James-Edeh',3,'approved'),
('idris-abdulrasheed','Idris Abdulrasheed',4,'approved'),
('musa-mubarak','Musa Mubarak',13,'approved'),
('omeiza-christianah','Omeiza Christianah',7,'approved'),
('fatima-al-hassan','Fatima Al-Hassan',6,'approved'),
('iloke-emmanuel','Iloke Emmanuel',10,'approved'),
('bankole-oluwakemi','Bankole Oluwakemi',8,'approved'),
('tunde-balogun','Tunde Balogun',15,'approved')
on conflict(slug) do nothing;

select setval(pg_get_serial_sequence('public.opportunities','id'), coalesce((select max(id) from public.opportunities),1), true);
