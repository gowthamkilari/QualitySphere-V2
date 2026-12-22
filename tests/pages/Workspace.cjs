class Workspace {
 constructor(page){this.page=page;this.login=page.getByRole('button',{name:'Sign in'});this.title=page.getByLabel('Title',{exact:true});this.severity=page.getByLabel('Severity');this.create=page.getByRole('button',{name:'Create defect'});}
 async signIn(role,password){await this.page.goto('/');await this.page.getByLabel('Username').fill(role);await this.page.getByLabel('Password').fill(password);await this.login.click();await this.create.waitFor();}
 async report(title,severity='high'){await this.title.fill(title);await this.severity.selectOption(severity);await this.create.click();await this.page.getByText('Defect created',{exact:true}).waitFor();}
 row(title){return this.page.getByTestId('defect-row').filter({hasText:title});}
}
module.exports={Workspace};
