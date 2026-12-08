// each row is [difficulty (1 easy - 3 hard), question, correct answer, wrong, wrong, wrong, explanation]
const BANK={
junior:[
 [1,"What makes a strong password?","A long mix of letters, numbers and symbols","Your pet's name","1234","Your birthday","Long, mixed passwords are much harder to guess."],
 [1,"Who should you share your password with?","Only a parent or trusted adult","Your best friend","Anyone who asks nicely","Everyone in your class","Passwords are private. Only share them with a trusted adult."],
 [1,"A stranger online asks where you live. What do you do?","Don't tell them and tell a trusted adult","Tell them your street","Send a photo of your house","Ask them to guess","Never share where you live with people you only know online."],
 [1,"A pop-up says YOU WON A FREE PHONE. What is it most likely to be?","A scam","A real prize","A gift from your school","A system update","Surprise prizes are a common trick to steal your details."],
 [1,"Something online makes you feel upset or scared. What should you do?","Tell a trusted adult","Keep it secret","Reply angrily","Delete your account without telling anyone","Telling an adult helps you stay safe."],
 [2,"What is 'phishing'?","A trick message that tries to steal your details","A type of fishing game","A fast internet connection","A way to back up photos","Phishing messages pretend to be someone you trust."],
 [2,"Which of these should you keep private?","Your home address","Your favourite colour","Your favourite food","Your favourite cartoon","Your address is personal information."],
 [2,"What does the padlock in a web address bar mean?","The connection is encrypted","The website is 100% safe","The site is free","The site is for kids only","A padlock means private connection, but the site can still be fake."],
 [2,"Why should you keep your software updated?","Updates fix security problems","To make the screen brighter","To use up storage","To drain the battery","Updates patch holes that attackers could use."],
 [3,"What is malware?","Software designed to cause harm","A type of keyboard","A safe game","A school website","Malware includes viruses, spyware and ransomware."],
 [3,"Why is using the same password everywhere risky?","If one site is hacked, all your accounts are at risk","It makes the computer slower","It uses more data","It is against the law","Use a different password for every account."],
 [3,"What is two-factor authentication (2FA)?","Using two different proofs to log in","Having two passwords that are the same","Logging in on two devices","Two people sharing an account","2FA adds a second check, like a code sent to your phone."]
],
mid:[
 [1,"Which is the safest way to create a password?","Use a passphrase of several random words","Use your name and birth year","Use 'password1'","Use the same one everywhere","Long random passphrases are strong and easier to remember."],
 [1,"What is a phishing email most likely to do?","Urge you to click a link and enter details","Fix your computer","Delete spam","Update your antivirus automatically","Phishing creates urgency to make you act without thinking."],
 [1,"What should you do before clicking a link in an unexpected message?","Check where it really leads","Click it quickly","Forward it to all your friends","Reply with your password","Hover over links to see the real address first."],
 [1,"Which setting helps protect your social media privacy?","Making your account private","Accepting all friend requests","Sharing your location publicly","Using one password for everything","Private accounts limit who can see what you share."],
 [1,"What is cyberbullying?","Using technology to hurt or harass someone","Playing online games","Chatting with friends","Using a VPN","Cyberbullying should always be reported to a trusted adult."],
 [2,"What does a firewall do?","Filters network traffic to block threats","Speeds up the internet","Stores passwords","Deletes old files","Firewalls act as a barrier between your device and the network."],
 [2,"What is a VPN mainly used for?","Encrypting your connection and hiding your IP address","Making games load faster","Removing all viruses","Blocking all adverts","A VPN protects your traffic, but it does not stop malware."],
 [2,"What is social engineering?","Tricking people into giving up information","Building social media apps","Fixing computer networks","Designing websites","Attackers target people, not just computers."],
 [2,"Why is public Wi-Fi risky?","Others on the network may intercept your data","It always has viruses","It is too slow to use","It is illegal to use","Avoid logging in to important accounts on open Wi-Fi."],
 [3,"What is ransomware?","Malware that locks your files and demands payment","A program that speeds up a PC","A password manager","A type of firewall","Regular backups are the best defence against ransomware."],
 [3,"What is a 'brute force' attack?","Trying many passwords until one works","Physically stealing a computer","Sending fake emails","Overloading a server with traffic","Long, unique passwords make brute force attacks impractical."],
 [3,"What does HTTPS provide that HTTP does not?","Encrypted communication with the website","Faster page loading","Free content","Protection from all malware","HTTPS stops others reading data in transit."]
],
senior:[
 [1,"What is multi-factor authentication?","Requiring more than one type of proof to log in","Using a very long password","Logging in from several devices","Sharing a login with a team","MFA combines something you know, have or are."],
 [1,"What is the main purpose of a password manager?","Store unique strong passwords securely","Make passwords easier to guess","Share passwords publicly","Remove the need for any security","It lets you use a different strong password for every account."],
 [1,"What is phishing?","Fraudulent messages that impersonate trusted sources","Scanning a network for open ports","Encrypting a hard drive","Backing up data to the cloud","Phishing can arrive by email, text, calls or social media."],
 [1,"What does UK GDPR mainly relate to?","Protecting personal data and privacy","Speeding up broadband","Regulating video games","Setting school password rules","It gives people rights over how their personal data is used."],
 [1,"What is the best response to a suspicious attachment from an unknown sender?","Don't open it and report or delete it","Open it to check","Forward it to a friend","Reply asking if it's safe","Unexpected attachments are a common way to spread malware."],
 [2,"What is SQL injection?","Inserting malicious database commands through input fields","Installing a database update","Encrypting a database","Backing up SQL data","Validating and parameterising input prevents it."],
 [2,"What does encryption do?","Scrambles data so only authorised parties can read it","Deletes data permanently","Compresses files to save space","Hides your IP address only","Encryption protects data stored and in transit."],
 [2,"What is a man-in-the-middle attack?","An attacker secretly intercepts communication between two parties","An attacker guesses a password","An attacker crashes a server with traffic","A user shares their screen","HTTPS and certificates help defend against it."],
 [2,"What is a zero-day vulnerability?","A flaw unknown to the vendor with no patch yet","A bug fixed on the day of release","A virus that lasts one day","A flaw that takes zero effort to fix","Attackers can exploit it before a fix exists."],
 [3,"What is a DDoS attack?","Flooding a service with traffic from many sources to overwhelm it","Stealing passwords through fake sites","Encrypting files for ransom","Intercepting Wi-Fi signals","DDoS aims to make a service unavailable."],
 [3,"Why are passwords salted before hashing?","So identical passwords produce different hashes","To make them shorter","To allow them to be decrypted","To speed up logins","Salting defeats precomputed rainbow-table attacks."],
 [3,"What does the principle of least privilege mean?","Giving users only the access they need","Giving all users admin rights","Removing all passwords","Allowing everyone to share accounts","It limits the damage if an account is compromised."]
]
};
