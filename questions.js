// QUESTION DATABASE
// Each row is [difficulty, question, correct answer, wrong, wrong, wrong, explanation]
// difficulty: 1 = EASY, 2 = MEDIUM, 3 = HARD (relative to the age group)
// The game picks questions by difficulty (see "Difficulty" in Settings) and shuffles the answer order,
// so row order does not matter. Keep a healthy number of rows in every difficulty: aim for 7+ each.
const BANK={
 junior:[
  // ---- EASY ----
  [1,"Who can you share your password with?","Only a trusted adult","Your best friend","Anyone who asks nicely","Everyone in your class","Passwords are private. Only a trusted adult should ever help with them."],
  [1,"A stranger online asks where you live. What do you do?","Don’t answer and tell a trusted adult","Tell them your street","Send a photo of your house","Give a fake name, then your address","Never give your location to strangers."],
  [1,"A pop-up says “You won a free phone! Click here!” What now?","Close it and don’t click","Click it fast","Type in your details","Share it with friends","Fake prizes are a trick to steal your details or install a virus."],
  [1,"Which is OK to share online?","Your favourite colour","Your home address","Your phone number","Your password","A favourite colour can’t be used to find or harm you."],
  [1,"You see something upsetting online. What do you do?","Tell a trusted adult","Keep it a secret","Share it with friends","Search for more like it","An adult can support you and report it."],
  [1,"Which password is strongest?","T!ger7Blue$Jump","rex2014","password","12345678","It is long and mixes capitals, numbers and symbols."],
  [1,"What is a trusted adult?","A grown-up you know and feel safe with","Anyone online who seems nice","A stranger in a game","A player with a cool avatar","Think of a parent, carer or teacher."],
  // ---- MEDIUM ----
  [2,"What does the padlock in the browser bar mean?","The connection is encrypted","The site is 100% safe","The site is only for kids","The site is free","It only means your data is scrambled in transit. Bad sites can have it too."],
  [2,"Why should you update your apps and devices?","To fix security holes","To make them slower","To delete your photos","You never need to","Updates patch weaknesses that criminals could use."],
  [2,"An online friend wants to meet in person. What do you do?","Tell a trusted adult and don’t go alone","Go and meet them","Keep it secret","Give them your address first","People online may not be who they say they are."],
  [2,"Why not use the same password everywhere?","If one is stolen, all your accounts are at risk","It is too easy to remember","It is against the law","It uses more data","Criminals try stolen passwords on other sites."],
  [2,"Which is the safest username?","StarGamer42","EmmaJonesAge10","TomFromOakSchool","12MapleRoadSam","It doesn’t reveal your name, age, school or address."],
  [2,"Someone sends you a mean message. Best action?","Don’t reply, save it and tell a trusted adult","Reply with something meaner","Delete your account","Forward it to everyone","Saved messages are proof, and an adult can help."],
  [2,"What is a computer virus?","A harmful program that can damage files","A bug living in the keyboard","A type of game","A fast internet connection","A virus is malicious software that can damage or steal your files."],
  // ---- HARD ----
  [3,"Who can see a photo you post publicly?","Lots of people, even strangers","Only your family","Only your friends","Nobody","Public means anyone can see it, copy it or share it."],
  [3,"What is a cookie on a website?","A small file that remembers things about you","A snack for your computer","A type of virus","A game coin","Cookies let websites remember you, like items in a basket."],
  [3,"What is phishing?","A fake message that tricks you into giving details","Catching fish online","A type of game","A fast connection","Phishing messages pretend to be real companies or friends."],
  [3,"What is identity theft?","Someone pretending to be you using your details","Losing your lunch","Forgetting your name","Changing your username","Criminals use stolen details to pretend to be someone else."],
  [3,"You think someone knows your password. What do you do?","Change it and tell an adult","Keep using it","Tell everyone","Do nothing","A new password locks them out, and an adult can check for damage."],
  [3,"A firewall is like…","A security guard for your network","A fire alarm","A TV remote","A spare battery","It checks what tries to come in and blocks dangerous things."],
  [3,"Why are “free gift” links in games risky?","They may steal your login details","They always give gifts","They speed up the game","They come from the game company","Scammers use fake gifts to steal logins."]
 ],
 mid:[
  // ---- EASY ----
  [1,"What is phishing?","Tricking you into giving away personal info","Catching fish online","A type of firewall","Speeding up Wi-Fi","Phishing uses fake messages or sites to steal passwords and details."],
  [1,"What is malware?","Software designed to cause harm","A broken keyboard","A free antivirus","A backup tool","Malware is short for malicious software, such as viruses and spyware."],
  [1,"Which is a common sign of a phishing email?","Urgent threats and a suspicious sender address","Your name spelt correctly","A message from a friend you know","A plain text email","Phishers create panic to rush you."],
  [1,"What is a digital footprint?","The trail of data you leave online","Footprints on a keyboard","The size of a device","A backup drive","Everything you post, search and sign up for adds to it."],
  [1,"Best way to keep lots of passwords safe?","A password manager","A sticky note on the monitor","One password everywhere","A file called passwords.txt","A manager stores unique passwords in an encrypted vault."],
  [1,"Where is the safest place to download apps?","Official app stores","Any link you’re sent","Pirate sites","Pop-up adverts","Official stores check apps, and unofficial sources often carry malware."],
  [1,"Which setting controls who sees your posts?","Privacy settings","Brightness settings","Volume settings","Language settings","Privacy settings let you choose your audience."],
  // ---- MEDIUM ----
  [2,"What is two-factor authentication (2FA)?","A second proof of identity when you log in","Two identical passwords","Logging in twice","Using two devices at once","Even if a password is stolen, the thief still needs the second factor."],
  [2,"You are on café public Wi-Fi. Safest choice?","Avoid logging into important accounts","Do your online banking","Share files with strangers","Turn off your antivirus","Others on public Wi-Fi may be able to watch your traffic."],
  [2,"What is smishing?","Phishing sent by text message","Smiling selfies","A type of firewall","A game cheat","Smishing is SMS phishing. Don’t tap links in unexpected texts."],
  [2,"You get a verification code you didn’t ask for. What does it suggest?","Someone may be trying to get into your account","Your phone is broken","You won a prize","A friend is saying hello","Change your password straight away."],
  [2,"Why check app permissions?","Apps may ask for more access than they need","Apps always need everything","It saves battery","It removes ads","A torch app doesn’t need your contacts."],
  [2,"What is catfishing?","Pretending to be someone else online","Fishing with a phone","Making a meme","Deleting accounts","Fake profiles are used to trick people."],
  [2,"You find a USB drive on the street. What should you do?","Avoid it, it could contain malware","Plug it in to see","Share it with friends","Format it on your PC","Criminals leave infected drives hoping someone plugs them in."],
  // ---- HARD ----
  [3,"What is a data breach?","When private data is stolen or exposed","A broken screen","A slow download","A battery fault","Change your password if a service you use is breached."],
  [3,"What is a botnet?","Many infected devices controlled by an attacker","A chat app","A robot toy","A search engine","Owners often don’t know their device is part of one."],
  [3,"What is a trojan?","Malware disguised as legitimate software","A Greek board game","A fast router","An antivirus tool","Like the wooden horse, it looks harmless but hides something harmful."],
  [3,"What does a VPN do on public Wi-Fi?","Hides your traffic from others on the network","Makes you invisible to everyone","Removes all viruses","Doubles your speed","It encrypts your connection, but doesn’t remove malware or make you anonymous."],
  [3,"What does https in a web address mean?","The connection is encrypted","The site is guaranteed trustworthy","The site is run by the government","The site loads faster","Scam sites can use https too."],
  [3,"What is doxxing?","Publishing someone’s private details without permission","Naming a file","Copying a document","Typing very fast","It can put people at real risk."],
  [3,"What is a QR code scam?","A fake code that leads to a harmful site","A discount offer","A faster scan","A new camera feature","Scammers stick fake codes over real ones."]
 ],
 senior:[
  // ---- EASY ----
  [1,"What does ransomware do?","Encrypts files and demands payment","Speeds up your PC","Blocks adverts","Backs up your data","Offline backups are the best defence."],
  [1,"What is a DDoS attack?","Flooding a service with traffic to knock it offline","Stealing a password","Guessing a PIN","Cloning a SIM card","Many devices overwhelm one target at once."],
  [1,"What does HTTPS add to HTTP?","Encryption of data in transit","Faster downloads","Free hosting","Anonymous browsing","HTTPS uses TLS between browser and server."],
  [1,"What is spear phishing?","Targeted phishing aimed at a specific person","Phishing with a harpoon","Random mass spam","A fake antivirus","Attackers research the victim to seem convincing."],
  [1,"What is a keylogger?","Malware that records what you type","A key holder","A game cheat","A backup tool","It can capture passwords and messages."],
  [1,"What is social engineering?","Manipulating people into revealing secrets","Building social networks","Coding a social app","Designing a firewall","It exploits human trust rather than technical flaws."],
  [1,"Multi-factor authentication combines something you…","Know, have or are","Only know","Only own","Only type","For example a password, a phone and a fingerprint."],
  // ---- MEDIUM ----
  [2,"What is a zero-day vulnerability?","A flaw unknown to the vendor with no patch yet","A bug fixed in zero days","A virus that lasts one day","A test with zero users","Defenders have had zero days to fix it."],
  [2,"What is a man-in-the-middle attack?","Secretly intercepting communication between two parties","A hacker in the same room","Hacking a manager’s PC","A faulty router","The attacker can read or alter messages."],
  [2,"What is the principle of least privilege?","Users get only the access they need","Everyone gets admin rights","Remove all passwords","Allow guests everywhere","It limits the damage from a compromised account."],
  [2,"What is SQL injection?","Inserting malicious database commands through input fields","A database backup","A faster query","A login method","Parameterised queries prevent it."],
  [2,"What is cross-site scripting (XSS)?","Injecting malicious scripts into pages others view","A style sheet language","A CSS framework","A server protocol","The script runs in other users’ browsers."],
  [2,"Which UK law covers unauthorised access to computers?","Computer Misuse Act 1990","Road Traffic Act","Companies Act","Highway Code","It makes hacking a crime in the UK."],
  [2,"What is credential stuffing?","Using leaked login pairs on other sites","Stuffing a database","Filling in a form","Resetting a password","It works because people reuse passwords."],
  // ---- HARD ----
  [3,"Why are passwords salted before hashing?","So identical passwords get different hashes","To make them shorter","To let admins read them","To speed up login","A unique salt defeats precomputed rainbow tables."],
  [3,"What is zero trust?","Never trust, always verify every access request","Trust all internal users","No passwords needed","No firewalls needed","Every user and device is checked every time."],
  [3,"What is the difference between hashing and encryption?","A hash is one-way; encryption can be reversed with a key","They are identical","Hashing needs a key","Encryption is one-way","A hash can’t be turned back into the original data."],
  [3,"What is an evil twin attack?","A fake Wi-Fi hotspot copying a real one","A cloned phone","Duplicate emails","A spare router","Victims connect to the attacker’s network."],
  [3,"Why is security through obscurity weak?","Hidden details are often discovered","It is expensive only","It is illegal","It is too strong","Good security still works if the design is known."],
  [3,"What is data minimisation?","Collecting only the data you actually need","Compressing data","Deleting all data","Collecting everything possible","Data you never collect can’t be leaked. It’s a UK GDPR principle."],
  [3,"What is the difference between a vulnerability and a threat?","A vulnerability is a weakness; a threat can exploit it","They mean the same","A threat is a patch","A vulnerability is an attacker","Risk comes from a threat meeting a vulnerability."]
 ]
};
