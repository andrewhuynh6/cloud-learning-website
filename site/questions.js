// Cloud questions for the game. In each entry the FIRST choice is the right one;
// the game shuffles them before showing. Add your own as you learn.
const QUESTIONS = {
  basics: [
    ['Why use more than one availability zone?', ['So one failure does not take your app down', 'To pay less', 'To get more services'], 'Zones are separate, so a problem in one can leave the others running.'],
    ['Gmail is an example of', ['SaaS', 'IaaS', 'PaaS'], 'You use finished software and manage none of the machines.'],
    ['Renting a virtual machine is an example of', ['IaaS', 'SaaS', 'A CDN'], 'You rent the infrastructure and manage what runs on it.'],
    ['With pay-as-you-go, you', ['Pay for what you use', 'Buy servers up front', 'Never pay'], 'The bill follows usage.'],
    ['A region is', ['A geographic area with several zones', 'One single server', 'A type of database'], 'Each region holds several availability zones.'],
    ['Which is a normal cloud engineer task?', ['Automating how an app gets deployed', 'Designing company logos', 'Soldering circuit boards'], 'Automation is a large part of the job.'],
    ['Describing servers and networks in code is called', ['Infrastructure as code', 'Object storage', 'Load balancing'], 'Terraform is a common tool for it.'],
    ['Azure is a cloud provider run by', ['Microsoft', 'Amazon', 'Google'], 'AWS is Amazon, Google Cloud is Google.']
  ],
  compute: [
    ['Code should run only when a file is uploaded. Best fit?', ['A function (Lambda)', 'A virtual machine running all month', 'A bigger laptop'], 'Functions run on an event and you pay per use.'],
    ['On EC2, who updates the operating system?', ['You', 'AWS always', 'Your visitors'], 'With a virtual machine, the operating system is your job.'],
    ['What problem do containers mainly solve?', ['An app working on one machine but not another', 'Slow internet', 'Forgotten passwords'], 'The app travels with its dependencies.'],
    ['Adding a second copy of the app is', ['Scaling out', 'Scaling up', 'Caching'], 'More copies is out; a bigger machine is up.'],
    ['What shares requests between several servers?', ['A load balancer', 'A bucket', 'A budget'], 'It spreads traffic and skips unhealthy servers.'],
    ['Which tool builds container images?', ['Docker', 'DNS', 'IAM'], 'Docker packages an app into an image.'],
    ['With Lambda, you manage', ['Your code and settings', 'The physical server', 'The operating system patches'], 'AWS runs the servers underneath.'],
    ['Auto scaling', ['Adds or removes capacity as demand changes', 'Encrypts your files', 'Renames servers'], 'You pay for less when traffic is low.']
  ],
  storage: [
    ['Where would you put a website\'s images?', ['S3', 'A function', 'DNS'], 'Whole files read often suit object storage.'],
    ['A server needs a disk for its operating system. Use', ['EBS block storage', 'S3', 'DynamoDB'], 'Block storage behaves like a hard drive.'],
    ['You need SQL joins between customers and orders. Use', ['RDS', 'S3', 'CloudFront'], 'Joins are what relational databases do well.'],
    ['A new S3 bucket is, by default,', ['Private', 'Public', 'Deleted after a day'], 'You have to grant access on purpose.'],
    ['Several servers need the same shared folder. Use', ['EFS', 'A security group', 'Lambda'], 'EFS is shared file storage.'],
    ['DynamoDB finds an item mainly by its', ['Key', 'File size', 'Colour'], 'It is a key-value database.'],
    ['In S3, a stored file is called', ['An object', 'A subnet', 'A role'], 'Objects live in buckets.'],
    ['Why keep backups in another region?', ['To survive a regional problem', 'To make the app faster to code', 'To avoid passwords'], 'A copy far away is safe if one area fails.']
  ],
  networking: [
    ['What does DNS do?', ['Turns names into IP addresses', 'Encrypts traffic', 'Stores files'], 'Your browser needs an address before it can connect.'],
    ['A page shows 403. That means', ['Not allowed', 'Not found', 'All fine'], 'The server understood you and refused.'],
    ['Which port does HTTPS use?', ['443', '22', '80'], 'Port 22 is SSH and 80 is plain HTTP.'],
    ['A database should usually sit in', ['A private subnet', 'A public subnet open to everyone', 'A CDN'], 'Only your app should be able to reach it.'],
    ['A CDN makes pages faster by', ['Keeping copies near visitors', 'Deleting images', 'Using more passwords'], 'Less distance means less waiting.'],
    ['A security group works like', ['A firewall', 'A database', 'A bill'], 'It controls what can connect.'],
    ['404 means', ['Not found', 'Server crashed', 'Success'], '200 is success and 500 is a server error.'],
    ['A VPC is', ['Your own private network in the cloud', 'A kind of virtual CPU', 'A payment plan'], 'You decide its subnets and rules.']
  ],
  permissions: [
    ['A program only reads one bucket. Give it', ['Read access to that bucket', 'Administrator access', 'Your root password'], 'That is least privilege.'],
    ['You left a bucket public by mistake. Whose responsibility?', ['Yours', 'AWS', 'Your internet provider'], 'Settings are your side of shared responsibility.'],
    ['Where should an access key never go?', ['A public GitHub repo', 'A password manager', 'A credential file only on your computer'], 'Bots scan public repos for keys.'],
    ['The root user should be', ['Protected with MFA and rarely used', 'Your daily login', 'Shared with your team'], 'If it is stolen, everything is.'],
    ['MFA means', ['A second proof besides your password', 'A faster server', 'A free tier'], 'A stolen password alone is then not enough.'],
    ['An IAM policy describes', ['What actions are allowed on what', 'How fast a disk is', 'Where DNS points'], 'Who may do what to which thing.'],
    ['An IAM role gives', ['Temporary access something can take on', 'A permanent new computer', 'A discount'], 'No long-lived keys are needed.'],
    ['Under shared responsibility, AWS secures', ['Its data centres and hardware', 'Your passwords', 'Your app code'], 'You secure what you put in the cloud.']
  ],
  cost: [
    ['A budget alert', ['Sends a warning', 'Stops all services', 'Refunds you'], 'You still have to act on it.'],
    ['A forgotten test server that is still running', ['Keeps billing', 'Costs nothing if unused', 'Deletes itself'], 'You pay for running, not usefulness.'],
    ['Cheapest fit for rare, short tasks?', ['A function', 'A large server all month', 'Two large servers'], 'You pay only when it runs.'],
    ['Good habit after an experiment?', ['Delete what you made', 'Leave it for later', 'Share your login'], 'Clean up so nothing keeps billing.'],
    ['Which often costs money?', ['Sending data out to the internet', 'Reading the docs', 'Turning on MFA'], 'Data transfer out is a common surprise.'],
    ['Tags on resources help you', ['See what each project costs', 'Speed up DNS', 'Replace passwords'], 'Costs can be grouped by tag.'],
    ['Storage is mainly billed by', ['How much you keep and for how long', 'The file names', 'Your age'], 'Old files you never use still cost.'],
    ['Before building something new, you can', ['Estimate it with a pricing calculator', 'Only guess', 'Wait for the bill'], 'AWS has a free Pricing Calculator.']
  ]
};
if (typeof module !== 'undefined') module.exports = QUESTIONS;
