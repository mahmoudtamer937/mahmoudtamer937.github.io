/* بيعلّم على الصفحة الحالية عشان library.css يحط صورتها */
const markPage = () => { document.body.dataset.page = location.hash.split('/')[1] || ''; };
addEventListener('hashchange', markPage);
markPage();
